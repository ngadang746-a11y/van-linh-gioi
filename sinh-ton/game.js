import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { buildRoom, ROOM } from "./room.js";
import { createProfile } from "./profile.js";

const FLOORS = 15, HALF = 2, END = -27, HEIGHT = 3, STAIR = 6, RADIUS = 0.3, EYE = 1.6;
const DOOR_Z = [-3, -8, -13, -18, -23];
const $ = id => document.getElementById(id);

// ---------- lưu tiến trình ----------
const HOME = 2; // tầng có phòng 202 của nhân vật
let floor = HOME;
try { floor = Math.min(FLOORS, Math.max(1, Number(localStorage.getItem("sinh-ton-tang")) || HOME)); } catch {}
const saveFloor = () => { try { localStorage.setItem("sinh-ton-tang", floor); } catch {} };
const profile = createProfile();

// ---------- cảnh ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false; // phòng đứng yên, chỉ vẽ bóng khi cần
$("scene").append(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x030303);
scene.fog = new THREE.Fog(0x030303, 8, 34);
const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 80);
camera.rotation.order = "YXZ";
const resize = () => {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = innerWidth > innerHeight ? 65 : 78;
  camera.updateProjectionMatrix();
};
addEventListener("resize", resize);
resize();
scene.add(camera, new THREE.HemisphereLight(0xcfd6cc, 0x2a1c14, 0.55));
const torch = new THREE.SpotLight(0xfff1d0, 0, 16, 0.55, 0.5, 1.5);
torch.position.set(0.2, -0.15, 0);
torch.target.position.set(0, 0, -5);
camera.add(torch, torch.target);

// ---------- vân bề mặt ----------
function texture(size, draw) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  draw(c.getContext("2d"), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function speckle(g, size, count, colors, min, max) {
  for (let i = 0; i < count; i++) {
    g.fillStyle = colors[i % colors.length];
    const r = min + Math.random() * (max - min);
    g.beginPath();
    g.ellipse(Math.random() * size, Math.random() * size, r, r * (0.4 + Math.random()), Math.random() * 3, 0, 7);
    g.fill();
  }
}
// tường vôi vàng ố, chân tường mốc
const wallMap = texture(512, (g, s) => {
  g.fillStyle = "#c9c4a8";
  g.fillRect(0, 0, s, s);
  speckle(g, s, 5000, ["rgba(255,255,240,.12)", "rgba(110,100,75,.08)"], 1, 4);
  speckle(g, s, 60, ["rgba(90,85,62,.07)"], 10, 45);
  const grime = g.createLinearGradient(0, s * 0.6, 0, s);
  grime.addColorStop(0, "rgba(60,55,40,0)");
  grime.addColorStop(1, "rgba(60,55,40,.45)");
  g.fillStyle = grime;
  g.fillRect(0, s * 0.6, s, s * 0.4);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = "rgba(50,48,36,.35)";
    const y = s - Math.random() ** 2 * s * 0.35;
    g.fillRect(Math.random() * s, y, 1 + Math.random() * 4, 1 + Math.random() * 4);
  }
});
// gạch đỏ bóng
const tileMap = texture(512, (g, s) => {
  g.fillStyle = "#b0a596";
  g.fillRect(0, 0, s, s);
  for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) {
    const v = Math.random() * 18;
    g.fillStyle = `rgb(${112 + v},${52 + v / 2},${40 + v / 3})`;
    g.fillRect(x * 128 + 2, y * 128 + 2, 124, 124);
  }
  speckle(g, s, 2500, ["rgba(0,0,0,.14)", "rgba(220,210,190,.09)"], 1, 3);
  speckle(g, s, 25, ["rgba(200,190,170,.07)"], 8, 30);
});
const ceilingMap = texture(256, (g, s) => {
  g.fillStyle = "#b8b4a4";
  g.fillRect(0, 0, s, s);
  speckle(g, s, 1500, ["rgba(70,65,50,.1)", "rgba(255,255,255,.08)"], 1, 5);
});

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });
const materials = {
  wall: mat(0xffffff, { map: wallMap }),
  floor: mat(0xffffff, { map: tileMap, roughness: 0.32, metalness: 0.05 }),
  ceiling: mat(0xffffff, { map: ceilingMap }),
  skirt: mat(0x5a231c, { roughness: 0.4 }),
  iron: mat(0x55575a, { metalness: 0.65, roughness: 0.45 }),
  rust: mat(0x6e4030, { metalness: 0.5, roughness: 0.55 }),
  dark: mat(0x0b0c0d),
  pipe: mat(0x8d8b80, { metalness: 0.4, roughness: 0.5 }),
  box: mat(0xcfc7a4),
  night: new THREE.MeshBasicMaterial({ color: 0x101a2a })
};

const building = new THREE.Group();
scene.add(building);
const solids = []; // hình chữ nhật trên mặt sàn: {x0,x1,z0,z1}

// hộp; vân trải theo kích thước thật
function block(material, x, y, z, w, h, d, { solid = false, parent = building } = {}) {
  const geometry = new THREE.BoxGeometry(w, h, d);
  const uv = geometry.attributes.uv;
  const faces = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  const vertical = material === materials.wall;
  faces.forEach(([a, b], f) => {
    for (let i = f * 4; i < f * 4 + 4; i++) uv.setXY(i, uv.getX(i) * a / 2, uv.getY(i) * b / (vertical && f !== 2 && f !== 3 ? HEIGHT : 2));
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  if (solid) solids.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
  return mesh;
}
function wall(x, z, w, d, h = HEIGHT, y = 0) {
  block(materials.wall, x, y + h / 2, z, w, h, d, { solid: true });
}

// ---------- hành lang và 10 phòng ----------
const length = -END;
block(materials.floor, 0, -0.1, END / 2, HALF * 2, 0.2, length);
block(materials.ceiling, 0, HEIGHT + 0.1, END / 2, HALF * 2, 0.2, length);
// phần phòng trống nằm đúng chỗ phòng 202, ẩn đi ở tầng 2
const plainSlot = new THREE.Group();
building.add(plainSlot);
for (const side of [-1, 1]) {
  // tường hành lang, chừa ô cửa rộng 1,2 m
  let from = 0;
  for (const z of [...DOOR_Z, null]) {
    const to = z === null ? END : z + 0.6;
    const len = from - to;
    wall(side * (HALF + 0.1), (from + to) / 2, 0.2, len);
    block(materials.skirt, side * (HALF - 0.005), 0.17, (from + to) / 2, 0.02, 0.34, len);
    if (z !== null) {
      block(materials.wall, side * (HALF + 0.1), 2.75, z, 0.2, 0.5, 1.2);
      from = z - 0.6;
    }
  }
  // phòng trống
  block(materials.floor, side * 4.3, -0.1, -13, 4.2, 0.2, 25);
  block(materials.ceiling, side * 4.3, HEIGHT + 0.1, -13, 4.2, 0.2, 25);
  if (side < 0) {
    block(materials.wall, -6.5, HEIGHT / 2, -2.95, 0.2, HEIGHT, 5.1, { solid: true, parent: plainSlot });
    wall(-6.5, -15.55, 0.2, 20.1);
  } else wall(6.5, -13, 0.2, 25.2);
  for (let i = 0; i <= 5; i++) wall(side * 4.3, -0.5 - i * 5, 4.2, 0.16);
  for (const z of DOOR_Z) {
    // cửa sổ nhìn ra đêm
    const parent = side < 0 && z === ROOM.z ? plainSlot : building;
    block(materials.night, side * 6.38, 1.7, z, 0.04, 1.1, 1.4, { parent });
    for (const dz of [-0.7, -0.23, 0.23, 0.7]) block(materials.iron, side * 6.34, 1.7, z + dz, 0.04, 1.15, 0.04, { parent });
    for (const y of [1.14, 2.26]) block(materials.iron, side * 6.34, y, z, 0.04, 0.05, 1.44, { parent });
  }
  // cửa sổ song sắt và hộp điện trên hành lang
  for (const z of [-5.5, -15.5]) {
    block(materials.dark, side * (HALF - 0.01), 1.65, z, 0.02, 1.3, 1.1);
    for (let k = -0.5; k <= 0.5; k += 0.2) block(materials.iron, side * (HALF - 0.04), 1.65, z + k, 0.025, 1.36, 0.025);
    for (const y of [1.0, 1.45, 1.9, 2.3]) block(materials.iron, side * (HALF - 0.04), y, z, 0.025, 0.03, 1.14);
  }
  for (const z of [-10.5, -20.5]) block(materials.box, side * (HALF - 0.06), 2.25, z, 0.1, 0.34, 0.24);
  block(materials.pipe, side * (HALF - 0.08), HEIGHT - 0.12, END / 2, 0.08, 0.08, length);
}

// ---------- cầu thang ----------
const STEPS = 15;
function stairwell(group, from, dir, up) {
  // dir: hướng đi trên trục z; up: +1 đi lên, -1 đi xuống
  const depth = STAIR / STEPS;
  for (let i = 0; i < STEPS; i++) {
    const y = up * (i + 1) * HEIGHT / STEPS, z = from + dir * (i + 0.5) * depth;
    block(materials.floor, 0, y - 0.15, z, HALF * 2, 0.3, depth, { parent: group });
    block(materials.skirt, 0, y - (up > 0 ? 0.02 : -0.01), z - dir * depth / 2 * up, HALF * 2, 0.05, 0.05, { parent: group });
  }
  const mid = from + dir * STAIR / 2, h = HEIGHT * 2;
  const y = up > 0 ? h / 2 : 0;
  for (const side of [-1, 1]) block(materials.wall, side * (HALF + 0.1), y, mid, 0.2, h, STAIR + 0.4, { parent: group });
  block(materials.wall, 0, y, from + dir * (STAIR + 0.1), HALF * 2 + 0.4, h, 0.2, { parent: group });
  block(materials.ceiling, 0, up > 0 ? h + 0.1 : HEIGHT + 0.1, mid, HALF * 2, 0.2, STAIR, { parent: group });
  for (const side of [-1, 1]) {
    const rail = block(materials.iron, side * (HALF - 0.12), up * HEIGHT / 2 + 0.95, mid, 0.06, 0.06, Math.hypot(STAIR, HEIGHT), { parent: group });
    rail.rotation.x = -up * dir * Math.atan2(HEIGHT, STAIR);
  }
}
const upStairs = new THREE.Group(), downStairs = new THREE.Group(), entrance = new THREE.Group();
building.add(upStairs, downStairs, entrance);
stairwell(upStairs, END, -1, 1);
stairwell(downStairs, 0, 1, -1);
// tường hai bên và cuối cầu thang
for (const side of [-1, 1]) {
  solids.push({ x0: side > 0 ? HALF : -HALF - 0.2, x1: side > 0 ? HALF + 0.2 : -HALF, z0: END - STAIR, z1: END });
  solids.push({ x0: side > 0 ? HALF : -HALF - 0.2, x1: side > 0 ? HALF + 0.2 : -HALF, z0: 0, z1: STAIR });
}
// tầng 1: cửa chính đã khóa thay cho cầu thang xuống
block(materials.wall, 0, HEIGHT / 2, 0.1, HALF * 2, HEIGHT, 0.2, { parent: entrance });
block(materials.dark, 0, 1.15, -0.02, 1.7, 2.3, 0.04, { parent: entrance });
for (let x = -0.75; x <= 0.8; x += 0.15) block(materials.iron, x, 1.15, -0.06, 0.03, 2.3, 0.03, { parent: entrance });

// ---------- cửa sắt, biển số, nút mở ----------
// cửa dựng một lần rồi dùng chung cho cả 10 phòng; gốc tọa độ ở bản lề
function doorGeometry() {
  const parts = [];
  const add = (w, h, d, y, z) => parts.push(new THREE.BoxGeometry(w, h, d).translate(0, y, z));
  for (const z of [0.03, 0.6, 1.17]) add(0.07, 2.45, 0.06, 1.23, z);
  for (const y of [0.04, 0.9, 1.16, 2.1, 2.46]) add(0.07, 0.07, 1.2, y, 0.6);
  for (let z = 0.12; z < 1.15; z += 0.095) { add(0.025, 0.88, 0.025, 0.47, z); add(0.025, 0.95, 0.025, 1.62, z); }
  for (const y of [0.47, 1.62]) add(0.03, 0.025, 1.14, y, 0.6);
  add(0.03, 0.25, 1.14, 1.03, 0.6);
  for (let y = 2.17; y < 2.44; y += 0.07) add(0.05, 0.022, 1.14, y, 0.6);
  add(0.14, 0.05, 0.14, 1.04, 1.0);
  return mergeGeometries(parts);
}
const doorShape = doorGeometry();
function plate(text, w, h) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = Math.round(256 * h / w);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.25 }));
  mesh.userData.write = value => {
    const g = canvas.getContext("2d");
    g.fillStyle = "#1c2f7a";
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.strokeStyle = "#e8e8e8";
    g.lineWidth = 8;
    g.strokeRect(6, 6, canvas.width - 12, canvas.height - 12);
    g.fillStyle = "#fff";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `bold ${Math.min(canvas.height * 0.68, 420 / value.length)}px Arial`;
    g.fillText(value, canvas.width / 2, canvas.height / 2 + 4);
    t.needsUpdate = true;
  };
  mesh.userData.write(text);
  return mesh;
}
const doors = [];
for (const side of [-1, 1]) for (const z of DOOR_Z) {
  const hinge = new THREE.Group();
  hinge.position.set(side * (HALF + 0.08), 0, z - 0.6);
  hinge.add(new THREE.Mesh(doorShape, doors.length % 4 === 1 ? materials.rust : materials.iron));
  building.add(hinge);
  for (const dz of [-0.64, 0.64]) block(materials.iron, side * (HALF - 0.02), 1.26, z + dz, 0.08, 2.52, 0.08);
  block(materials.iron, side * (HALF - 0.02), 2.52, z, 0.08, 0.08, 1.36);
  const sign = plate("000", 0.46, 0.28);
  sign.position.set(side * (HALF - 0.02), 2.76, z);
  sign.rotation.y = -side * Math.PI / 2;
  building.add(sign);
  // nút mở cửa trên tường, đèn đỏ = đóng, xanh = mở
  block(materials.box, side * (HALF - 0.03), 1.25, z + 0.86, 0.06, 0.24, 0.16);
  const button = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
  button.position.set(side * (HALF - 0.075), 1.25, z + 0.86);
  building.add(button);
  const door = { side, z, hinge, sign, button, open: false, swing: 0, index: doors.length };
  button.userData.door = door;
  doors.push(door);
}
const floorSigns = [END + 0.02, -0.02].map((z, i) => {
  const sign = plate("TẦNG 1", 1, 0.34);
  sign.position.set(0, 2.72, z);
  sign.rotation.y = i === 0 ? 0 : Math.PI;
  building.add(sign);
  return sign;
});

const room = buildRoom(scene, renderer);
const homeDoor = () => floor === HOME ? doors[0] : null;
const inRoom = () => floor === HOME && player.x < -ROOM.inner && Math.abs(player.z - ROOM.z) < 2.5;

// ---------- đèn huỳnh quang nhấp nháy ----------
const lamps = [-3, -9, -15, -21, -29.5].map((z, i) => {
  const material = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const y = i === 4 ? 4.6 : HEIGHT - 0.06;
  block(materials.pipe, 0, y + 0.04, z, 1.3, 0.05, 0.14);
  block(material, 0, y - 0.01, z, 1.2, 0.05, 0.07);
  const light = new THREE.PointLight(0xe8f2e0, 9, 11, 1.6);
  light.position.set(0, y - 0.3, z);
  building.add(light);
  // mỗi bóng hỏng theo một kiểu khác nhau
  return { light, material, wait: Math.random() * 2, burst: 0, faulty: i === 1 || i === 3 };
});
function flicker(dt, t) {
  for (const lamp of lamps) {
    lamp.wait -= dt;
    if (lamp.wait <= 0) {
      lamp.burst = lamp.faulty ? 0.4 + Math.random() * 0.9 : 0.1 + Math.random() * 0.25;
      lamp.wait = lamp.burst + (lamp.faulty ? 0.5 + Math.random() * 2 : 3 + Math.random() * 7);
    }
    lamp.burst -= dt;
    const level = lamp.burst > 0 ? (Math.sin(t * 47 + lamp.wait * 13) > 0.1 ? 0.9 : 0.08) : 0.96 + Math.sin(t * 100) * 0.04;
    lamp.light.intensity = 9 * level;
    lamp.material.color.setScalar(0.15 + level * 0.85);
  }
}

// ---------- tầng ----------
function setFloor(n) {
  floor = n;
  saveFloor();
  for (const d of doors) {
    // ở tầng 2, phòng đầu hành lang mang số 202
    const order = n === HOME && d.index < 2 ? 1 - d.index : d.index;
    d.number = n * 100 + order + 1;
    d.sign.userData.write(String(d.number));
    d.open = false;
    d.swing = 0;
    d.hinge.rotation.y = 0;
    d.button.material.color.set(0xff3b30);
  }
  floorSigns[0].userData.write(n === FLOORS ? "SÂN THƯỢNG" : `LÊN TẦNG ${n + 1}`);
  floorSigns[1].userData.write(n === 1 ? "LỐI RA BỊ KHÓA" : `XUỐNG TẦNG ${n - 1}`);
  downStairs.visible = n > 1;
  entrance.visible = n === 1;
  plainSlot.visible = n !== HOME;
  room.show(n === HOME);
  $("where").textContent = `Tầng ${n}/${FLOORS}`;
}

// ---------- người chơi ----------
const player = { x: 0, z: -1.2, y: 0, yaw: 0, pitch: 0, stride: 0 };
const ground = z => z < END ? Math.min(1, (END - z) / STAIR) * HEIGHT : z > 0 ? -Math.min(1, z / STAIR) * HEIGHT : 0;

function blockers() {
  const list = floor === HOME ? solids.concat(room.solids) : solids.slice();
  // cánh cửa đóng chắn ô cửa; cửa mở thì nằm dọc theo tường phòng
  for (const d of doors) {
    const x = d.side * (HALF + 0.08);
    if (d.swing < 0.8) list.push({ x0: x - 0.06, x1: x + 0.06, z0: d.z - 0.6, z1: d.z + 0.6 });
    else list.push({ x0: Math.min(x, x + d.side * 1.2), x1: Math.max(x, x + d.side * 1.2), z0: d.z - 0.64, z1: d.z - 0.56 });
  }
  if (floor === 1) list.push({ x0: -HALF, x1: HALF, z0: 0, z1: 0.2 });
  return list;
}
function move(dx, dz) {
  const list = blockers();
  const hits = () => list.some(s => player.x + RADIUS > s.x0 && player.x - RADIUS < s.x1 && player.z + RADIUS > s.z0 && player.z - RADIUS < s.z1);
  // đi từng bước nhỏ để không xuyên qua vật mỏng
  const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 0.05) || 1;
  for (let i = 0; i < n; i++) {
    const x = player.x; player.x += dx / n; if (hits()) player.x = x;
    const z = player.z; player.z += dz / n; if (hits()) player.z = z;
  }
}

// ---------- âm thanh ----------
let audio = null;
function tone(freq, to, time, volume, type = "sawtooth") {
  try {
    audio ??= new AudioContext();
    audio.resume();
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(to, t + time);
    g.gain.setValueAtTime(volume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + time);
    o.connect(g).connect(audio.destination);
    o.start(t);
    o.stop(t + time);
  } catch {}
}

// ---------- tương tác ----------
let running = false, busy = false, toastTime = 0;
const toast = (text, time = 3) => { $("toast").textContent = text; toastTime = time; };

function nearestDoor() {
  let best = null, distance = 1.9;
  for (const d of doors) {
    const dist = Math.hypot(player.x - d.side * HALF, player.z - d.z);
    if (dist < distance) { best = d; distance = dist; }
  }
  return best;
}
function toggleDoor(d) {
  if (!d) return;
  if (d === homeDoor()) return inRoom() ? leaveRoom() : enterRoom();
  // không đóng cửa khi đang đứng giữa ô cửa
  if (d.open && Math.abs(player.z - d.z) < 0.95 && Math.abs(player.x - d.side * (HALF + 0.1)) < 0.55) return toast("Bạn đang đứng ở cửa.");
  // mở cửa vào trong phòng: đẩy người ra khỏi đường quét của cánh cửa
  if (!d.open && player.x * d.side > HALF + 0.1 && player.z < d.z) player.z = d.z + 0.1;
  d.open = !d.open;
  d.button.material.color.set(d.open ? 0x35e06a : 0xff3b30);
  tone(d.open ? 180 : 120, d.open ? 70 : 60, 0.6, 0.12);
  toast(d.open ? `Đã mở phòng ${d.number}. Căn phòng trống.` : `Đã đóng phòng ${d.number}.`);
}

// đứng trong phòng 202, cạnh giường, nhìn ra cửa sổ
const ROOM_SPOT = { x: -3.35, z: -3.35, y: 0, yaw: Math.PI / 2 + 0.16, pitch: -0.06 };
const HALL_SPOT = { x: -1.1, z: -2.6, y: 0, yaw: -0.12, pitch: 0 };
function through(spot, message) {
  if (busy) return;
  busy = true;
  release();
  tone(180, 70, 0.6, 0.12);
  $("fade").classList.add("on");
  setTimeout(() => {
    Object.assign(player, spot);
    $("fade").classList.remove("on");
    busy = false;
    toast(message);
  }, 380);
}
const enterRoom = () => through(ROOM_SPOT, "Phòng 202 của bạn.");
const leaveRoom = () => through(HALL_SPOT, "Hành lang tầng 2. Cầu thang ở cuối hành lang.");

function travel(next, z, yaw) {
  busy = true;
  $("fade").classList.add("on");
  setTimeout(() => {
    setFloor(next);
    Object.assign(player, { x: 0, z, y: 0, yaw, pitch: 0 });
    $("fade").classList.remove("on");
    busy = false;
    const up = profile.reach(next);
    toast(up ? `Tầng ${next}. Lên cấp ${up}!` : `Tầng ${next}`);
  }, 380);
}
function checkStairs() {
  if (player.z < END - STAIR + 0.6) {
    if (floor < FLOORS) travel(floor + 1, -1.2, 0);
    else win();
  } else if (floor > 1 && player.z > STAIR - 0.6) travel(floor - 1, END + 1.2, Math.PI);
}
function restart() {
  setFloor(HOME);
  Object.assign(player, ROOM_SPOT);
}
function win() {
  running = false;
  restart();
  $("intro").textContent = "Bạn đã lên tới sân thượng và sống sót!";
  showTitle("Chơi lại");
}

// ---------- điều khiển ----------
const keys = {};
let stickX = 0, stickZ = 0, stickId = null, look = null, run = false;
const joystick = $("joystick"), stick = $("stick");
function moveStick(e) {
  const r = joystick.getBoundingClientRect(), max = r.width * 0.34;
  let dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2;
  const d = Math.hypot(dx, dy);
  if (d > max) { dx *= max / d; dy *= max / d; }
  stickX = dx / max;
  stickZ = dy / max;
  stick.style.transform = `translate(${dx}px,${dy}px)`;
}
const release = () => { stickId = null; stickX = stickZ = 0; stick.style.transform = ""; };
joystick.addEventListener("pointerdown", e => { stickId = e.pointerId; joystick.setPointerCapture(e.pointerId); moveStick(e); });
joystick.addEventListener("pointermove", e => { if (e.pointerId === stickId) moveStick(e); });
for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) joystick.addEventListener(type, release);

const canvas = renderer.domElement, ray = new THREE.Raycaster();
canvas.addEventListener("pointerdown", e => {
  look = { id: e.pointerId, x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointermove", e => {
  if (!look || e.pointerId !== look.id) return;
  player.yaw -= (e.clientX - look.x) * 0.006;
  player.pitch = THREE.MathUtils.clamp(player.pitch - (e.clientY - look.y) * 0.006, -1.2, 1.2);
  look.x = e.clientX;
  look.y = e.clientY;
});
canvas.addEventListener("pointerup", e => {
  // chạm nhẹ vào nút đỏ/xanh trên tường cũng mở được cửa
  if (look && Math.hypot(e.clientX - look.startX, e.clientY - look.startY) < 10) {
    ray.setFromCamera({ x: e.clientX / innerWidth * 2 - 1, y: 1 - e.clientY / innerHeight * 2 }, camera);
    const point = new THREE.Vector3();
    const hit = doors.find(d => d.button.position.distanceTo(camera.position) < 2.5 && ray.ray.distanceSqToPoint(d.button.getWorldPosition(point)) < 0.04);
    if (hit) toggleDoor(hit);
  }
  look = null;
});
canvas.addEventListener("pointercancel", () => { look = null; });

const press = (id, fn) => $(id).addEventListener("pointerdown", e => { e.preventDefault(); fn(); });
press("doorBtn", () => toggleDoor(nearestDoor()));
$("goBtn").addEventListener("click", () => leaveRoom());
const toggleTorch = () => { torch.intensity = torch.intensity ? 0 : 40; $("lightBtn").classList.toggle("on", !!torch.intensity); tone(900, 700, 0.04, 0.05, "square"); };
press("lightBtn", toggleTorch);
press("runBtn", () => { run = !run; $("runBtn").classList.toggle("on", run); });
addEventListener("keydown", e => {
  keys[e.code] = true;
  if (!running || profile.open) return;
  if (e.code === "KeyE") toggleDoor(nearestDoor());
  if (e.code === "KeyF") toggleTorch();
});
addEventListener("keyup", e => { keys[e.code] = false; });
addEventListener("blur", () => { for (const k in keys) keys[k] = false; release(); look = null; });

function showTitle(label) {
  $("hud").hidden = true;
  $("title").hidden = false;
  $("playBtn").textContent = label ?? (floor === HOME ? "BẮT ĐẦU" : `Chơi tiếp (tầng ${floor})`);
  $("newBtn").hidden = floor === HOME;
  $("title").classList.toggle("room", floor === HOME);
}
async function start() {
  if (matchMedia("(pointer:coarse)").matches) {
    try { await document.documentElement.requestFullscreen(); await screen.orientation.lock("landscape"); } catch {}
  }
}
$("playBtn").addEventListener("click", () => {
  start();
  $("title").hidden = true;
  $("hud").hidden = false;
  running = true;
  tone(60, 55, 1.5, 0.05);
  toast(inRoom() ? "Muốn ra hành lang: quay lại cửa phòng rồi bấm TIẾP TỤC." : "Đi tới cửa rồi bấm Mở cửa. Cầu thang ở cuối hành lang.", 7);
});
$("newBtn").addEventListener("click", () => {
  restart();
  showTitle();
});
$("menuBtn").addEventListener("click", () => { running = false; release(); showTitle(); });

// ---------- vòng lặp ----------
function step(dt) {
  const forward = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0) + stickZ;
  const strafe = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + stickX;
  const len = Math.max(1, Math.hypot(forward, strafe));
  const speed = (run || keys.ShiftLeft ? 5 : 2.8) * dt / len;
  const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
  const before = { x: player.x, z: player.z };
  if (!busy) {
    move((strafe * cos + forward * sin) * speed, (forward * cos - strafe * sin) * speed);
    checkStairs();
  }
  player.stride += Math.hypot(player.x - before.x, player.z - before.z) * 3.4;
  player.y += (ground(player.z) - player.y) * Math.min(1, dt * 14);
  for (const d of doors) {
    d.swing += THREE.MathUtils.clamp((d.open ? 1 : 0) - d.swing, -dt * 2, dt * 2);
    d.hinge.rotation.y = d.side * d.swing * Math.PI / 2;
  }
  const near = nearestDoor();
  // trong phòng 202 phải đi ra sát cửa mới hiện nút vàng
  const exit = inRoom() && player.x > -3 && Math.abs(player.z - ROOM.z) < 0.9;
  $("goBtn").hidden = !exit;
  $("doorBtn").hidden = !near || inRoom();
  if (near) $("doorBtn").textContent = near === homeDoor() ? "Vào phòng 202" : `${near.open ? "Đóng" : "Mở"} cửa ${near.number}`;
  if ((toastTime -= dt) <= 0) $("toast").textContent = "";
}
let last = performance.now(), time = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  time += dt;
  const portrait = matchMedia("(orientation:portrait) and (pointer:coarse)").matches;
  if (running && !portrait && !profile.open) step(dt);
  flicker(dt, time);
  camera.position.set(player.x, player.y + EYE + Math.abs(Math.sin(player.stride)) * 0.03, player.z);
  camera.rotation.set(player.pitch, player.yaw, 0);
  renderer.render(scene, camera);
}
setFloor(floor);
if (floor === HOME) Object.assign(player, ROOM_SPOT);
showTitle();
$("playBtn").disabled = false;
requestAnimationFrame(loop);
window.ST = { player, doors, step, toggleDoor, get floor() { return floor; }, stop() { running = false; } };
