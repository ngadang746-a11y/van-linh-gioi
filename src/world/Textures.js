import * as THREE from "three";

// Vật liệu đá, đất, gỗ độ phân giải cao, tự tạo bằng mã (không cần tải ảnh).
// Mỗi loại gồm ảnh màu và bản đồ pháp tuyến để bề mặt nổi khối theo ánh sáng.
const SIZE = 512;
const cache = new Map();

const hash = (x, y, s) => {
  let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
// nhiễu lặp liền mạch
function noise(u, v, cells, seed) {
  const x = u * cells, y = v * cells, xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const at = (i, j) => hash((i + cells) % cells, (j + cells) % cells, seed);
  const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const fbm = (u, v, cells, seed) => noise(u, v, cells, seed) * 0.5 + noise(u, v, cells * 2, seed + 1) * 0.25 + noise(u, v, cells * 4, seed + 2) * 0.15 + noise(u, v, cells * 8, seed + 3) * 0.1;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// mỗi hàm trả về [màu RGB, độ cao 0..1]
const SURFACES = {
  wall(u, v) {
    const rows = 6;
    // viền đá hơi gồ ghề
    const wu = u + (fbm(u, v, 12, 5) - 0.5) * 0.025, wv = v + (fbm(u, v, 12, 9) - 0.5) * 0.025;
    const row = Math.floor(wv * rows), r = ((row % rows) + rows) % rows;
    const cols = 3 + (r % 2);
    const shifted = wu * cols + hash(r, 1, 3);
    const col = ((Math.floor(shifted) % cols) + cols) % cols;
    const fx = (shifted - Math.floor(shifted)) / cols, fy = (wv * rows - row) / rows;
    const edge = Math.min(fx, 1 / cols - fx, fy, 1 / rows - fy);
    const stone = smooth(0.006, 0.014, edge);
    const bevel = smooth(0.006, 0.05, edge);
    const grain = fbm(u, v, 24, 20), fine = noise(u, v, 256, 30), blot = fbm(u, v, 5, 40);
    const tone = hash(r, col, 7);
    let base = mix(mix([150, 145, 135], [176, 160, 138], hash(r, col, 11)), [128, 131, 132], tone);
    base = base.map(c => c * (0.72 + grain * 0.55 + (fine - 0.5) * 0.22 + (blot - 0.5) * 0.25));
    const mortar = [112, 105, 92].map(c => c * (0.75 + fine * 0.5));
    let color = mix(mortar, base, stone);
    // rêu bám ở khe và mảng ẩm
    const moss = smooth(0.56, 0.72, fbm(u, v, 6, 50)) * (1 - bevel * 0.75);
    color = mix(color, [74, 92, 42].map(c => c * (0.6 + fine * 0.8)), moss);
    const crack = 1 - smooth(0, 0.012, Math.abs(fbm(u, v, 7, 60) - 0.5));
    const cracked = crack * stone * (tone > 0.65 ? 1 : 0);
    color = color.map(c => c * (1 - cracked * 0.4));
    const height = stone * (0.35 + bevel * 0.4 + (grain - 0.5) * 0.5) + fine * 0.05 - cracked * 0.15 + moss * 0.06;
    return [color, height];
  },
  floor(u, v) {
    const big = fbm(u, v, 4, 70), grain = fbm(u, v, 32, 80), fine = noise(u, v, 256, 90);
    const pebble = smooth(0.7, 0.76, noise(u, v, 48, 100));
    let tone = 190 * (0.65 + big * 0.45 + (grain - 0.5) * 0.5 + (fine - 0.5) * 0.4);
    tone += pebble * 45;
    return [[tone, tone, tone * 0.96], grain * 0.5 + fine * 0.15 + pebble * 0.35];
  },
  wood(u, v) {
    const planks = 5, p = Math.floor(u * planks), fx = u * planks - p;
    const gap = smooth(0.015, 0.05, Math.min(fx, 1 - fx));
    const ring = Math.sin((u * 30 + fbm(u, v, 6, 110 + p) * 7) * Math.PI) * 0.5 + 0.5;
    const grain = noise(u, v, 256, 120);
    const frame = v < 0.12 || v > 0.88 || u < 0.08 || u > 0.92;
    const band = frame ? smooth(0, 0.01, Math.abs(Math.min(v - 0.12, 0.88 - v))) : 1;
    let color = mix([112, 70, 36], [168, 116, 66], ring * 0.6 + hash(p, 0, 130) * 0.4);
    color = color.map(c => c * (0.8 + grain * 0.35) * (0.35 + 0.65 * gap * band) * (frame ? 0.82 : 1));
    // đinh sắt ở bốn góc
    const nail = [[0.04, 0.06], [0.96, 0.06], [0.04, 0.94], [0.96, 0.94]].some(([a, b]) => Math.hypot(u - a, v - b) < 0.018);
    if (nail) color = [70, 70, 76];
    return [color, gap * band * 0.5 + (frame ? 0.35 : 0) + ring * 0.08 + grain * 0.05 + (nail ? 0.4 : 0)];
  }
};

export function surface(kind) {
  if (cache.has(kind)) return cache.get(kind);
  const color = new ImageData(SIZE, SIZE), normal = new ImageData(SIZE, SIZE);
  const heights = new Float32Array(SIZE * SIZE);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const i = y * SIZE + x;
    const [rgb, h] = SURFACES[kind](x / SIZE, y / SIZE);
    heights[i] = h;
    color.data.set([rgb[0], rgb[1], rgb[2], 255], i * 4);
  }
  const at = (x, y) => heights[((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)];
  const strength = kind === "floor" ? 2.5 : 5;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const nx = (at(x - 1, y) - at(x + 1, y)) * strength, ny = (at(x, y + 1) - at(x, y - 1)) * strength;
    const len = Math.hypot(nx, ny, 1);
    normal.data.set([(nx / len * 0.5 + 0.5) * 255, (ny / len * 0.5 + 0.5) * 255, (1 / len * 0.5 + 0.5) * 255, 255], (y * SIZE + x) * 4);
  }
  const make = (data, isColor) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = SIZE;
    canvas.getContext("2d").putImageData(data, 0, 0);
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const result = { map: make(color, true), normalMap: make(normal, false) };
  cache.set(kind, result);
  return result;
}

// Trải ảnh theo kích thước thật của từng mặt hộp để đá không bị kéo giãn.
export function scaleUV(geometry, w, h, d, tile) {
  const uv = geometry.attributes.uv;
  const faces = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  faces.forEach(([a, b], f) => {
    for (let i = f * 4; i < f * 4 + 4; i++) uv.setXY(i, uv.getX(i) * a / tile, uv.getY(i) * b / tile);
  });
}
