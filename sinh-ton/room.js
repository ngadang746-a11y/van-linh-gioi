// Phòng 202: dựng theo ảnh bối cảnh. u = độ sâu tính từ cửa, v = ngang (+ là bên phải), y = cao
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export const ROOM = { z: -3, inner: 2.2, depth: 4.2, half: 2.42 };

export function buildRoom(scene, renderer) {
  const group = new THREE.Group(), solids = [];
  scene.add(group);
  const loader = new THREE.TextureLoader();
  const load = (file, repeatX = 1, repeatY = 1) => {
    const t = loader.load(file, () => { renderer.shadowMap.needsUpdate = true; });
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    return t;
  };
  const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.88, ...extra });
  const planks = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const g = c.getContext("2d");
    for (let i = 0; i < 10; i++) {
      const v = Math.random() * 24;
      g.fillStyle = `rgb(${82 + v},${66 + v * 0.8},${50 + v * 0.6})`;
      g.fillRect(0, i * 51.2, 512, 51.2);
      for (let k = 0; k < 70; k++) {
        g.fillStyle = k % 3 ? "rgba(30,20,12,.22)" : "rgba(210,190,160,.1)";
        g.fillRect(Math.random() * 512, i * 51.2 + Math.random() * 50, 10 + Math.random() * 90, 1);
      }
      g.fillStyle = "rgba(15,10,6,.85)";
      g.fillRect(0, i * 51.2, 512, 2);
      g.fillRect(Math.random() * 512, i * 51.2, 2, 51);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  })();
  const M = {
    wall: mat(0xffffff, { map: load("tuong.webp", 2, 1) }),
    wallSmall: mat(0xffffff, { map: load("tuong.webp") }),
    floor: mat(0xffffff, { map: planks, roughness: 0.7 }),
    ceiling: mat(0xb9b6a8, { map: load("tuong.webp", 2, 2) }),
    wood: mat(0xe0c4a0, { map: load("go.webp"), roughness: 0.55 }),
    darkWood: mat(0x6a503c, { map: load("go.webp"), roughness: 0.6 }),
    cloth: mat(0xc2bba8), blanket: mat(0x6f6b60), curtain: mat(0x5b4c40, { side: THREE.DoubleSide }),
    frame: mat(0xc9c9bd, { roughness: 0.6 }), metal: mat(0x77786f, { metalness: 0.5, roughness: 0.5 }),
    hole: mat(0x0c0a08), brick: mat(0x8a6a58), rubble: mat(0x8d8a84), white: mat(0xd6d6ce)
  };

  const xz = (u, v) => [-(ROOM.inner + u), ROOM.z - v];
  function box(m, u, v, y, du, dv, h, { solid = false, cast = true, parent = group } = {}) {
    const [x, z] = xz(u, v);
    const mesh = new THREE.Mesh(m === M.cloth || m === M.blanket
      ? new RoundedBoxGeometry(du, h, dv, 3, Math.min(du, h, dv) * 0.45)
      : new THREE.BoxGeometry(du, h, dv), m);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    parent.add(mesh);
    if (solid) solids.push({ x0: x - du / 2, x1: x + du / 2, z0: z - dv / 2, z1: z + dv / 2 });
    return mesh;
  }

  const D = ROOM.depth, H = ROOM.half;
  // sàn, trần, tường
  box(M.floor, D / 2, 0, -0.012, D, H * 2, 0.03, { cast: false });
  box(M.ceiling, D / 2, 0, 3.0, D, H * 2, 0.02, { cast: false });
  for (const v of [-H + 0.01, H - 0.01]) box(M.wall, D / 2, v, 1.5, D, 0.02, 3, { cast: false });
  for (const v of [-1.51, 1.51]) box(M.wallSmall, 0.01, v, 1.5, 0.02, 1.82, 3, { cast: false });
  box(M.wallSmall, 0.01, 0, 2.75, 0.02, 1.2, 0.5, { cast: false });
  // tường cửa sổ: cửa ban công v -0.15..0.85, cửa sổ 0.85..2.25
  box(M.wallSmall, D - 0.03, (-H - 0.15) / 2, 1.5, 0.06, H - 0.15, 3);
  box(M.wallSmall, D - 0.03, 1.05, 2.73, 0.06, 2.4, 0.54);
  box(M.wallSmall, D - 0.08, 1.55, 0.45, 0.16, 1.4, 0.9);
  box(M.wallSmall, D - 0.03, (2.25 + H) / 2, 1.5, 0.06, H - 2.25, 3);
  box(M.frame, D - 0.12, 1.55, 0.92, 0.3, 1.5, 0.05);
  const bar = (v, y, dv, h) => box(M.frame, D - 0.05, v, y, 0.06, dv, h);
  for (const v of [-0.15, 0.85, 1.55, 2.25]) bar(v, v < 0.9 ? 1.23 : 1.69, 0.07, v < 0.9 ? 2.46 : 1.5);
  for (const y of [0.97, 1.9, 2.44]) bar(1.55, y, 1.45, 0.06);
  bar(0.35, 2.44, 1.05, 0.06);
  bar(0.35, 1.98, 1.05, 0.04);
  // kính vỡ còn dính trên khung
  const glass = new THREE.MeshBasicMaterial({ color: 0xbfd4e6, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
  for (const [v, y, a, b] of [[-0.13, 2.41, 0.4, -0.45], [0.83, 2.41, -0.3, -0.6], [0.87, 0.99, 0.45, 0.35], [2.22, 0.99, -0.35, 0.6], [2.22, 2.41, -0.5, -0.3], [1.52, 1.93, -0.35, 0.3]]) {
    const [x, z] = xz(D - 0.05, v);
    const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -a), new THREE.Vector3(0, b, 0)]);
    const piece = new THREE.Mesh(g, glass);
    piece.position.set(x, y, z);
    group.add(piece);
  }
  // thành phố đổ nát bên ngoài
  const city = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 5.7), new THREE.MeshBasicMaterial({ map: load("thanh-pho.webp"), fog: false, toneMapped: false }));
  const [cx, cz] = xz(D + 2.1, 0.7);
  city.position.set(cx, 1.65, cz);
  city.rotation.y = Math.PI / 2;
  group.add(city);
  // gạch vụn ngoài ban công
  for (let i = 0; i < 60; i++) {
    const s = 0.08 + Math.random() * 0.24;
    const r = box(i % 3 ? M.rubble : M.brick, D + 0.25 + Math.random() * 1.2, -0.5 + Math.random() * 2.6, Math.random() * 0.22, s, s * 1.5, s * 0.5, { cast: false });
    r.rotation.set(Math.random(), Math.random() * 3, Math.random());
  }

  // rèm rách
  for (const [v, w] of [[-0.42, 0.34], [2.23, 0.32]]) {
    for (let i = 0; i < 5; i++) box(M.curtain, D - 0.18 - (i % 2) * 0.05, v + (i - 2) * w / 5, 1.5 + (i % 3) * 0.07, 0.03, w / 5 + 0.01, 2.4 - (i % 3) * 0.14);
  }
  box(M.darkWood, D - 0.14, 0.95, 2.74, 0.05, 2.95, 0.07);
  // lò sưởi
  for (let i = 0; i < 11; i++) box(M.metal, D - 0.23, 1.05 + i * 0.1, 0.47, 0.09, 0.065, 0.62);
  for (const y of [0.22, 0.72]) box(M.metal, D - 0.23, 1.55, y, 0.05, 1.12, 0.05);
  solids.push({ x0: -(ROOM.inner + D), x1: -(ROOM.inner + D - 0.3), z0: ROOM.z - 2.2, z1: ROOM.z - 0.95 });

  // giường gỗ, đầu giường dựa tường trái
  const u = 3.25;
  box(M.wood, u, -H + 0.09, 0.62, 1.44, 0.08, 0.85);
  const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.69, 0.69, 0.08, 28, 1, false, -Math.PI / 2, Math.PI), M.wood);
  const [ax, az] = xz(u, -H + 0.09);
  arch.position.set(ax, 1.04, az);
  arch.rotation.x = -Math.PI / 2;
  arch.scale.z = 0.24;
  arch.castShadow = true;
  group.add(arch);
  box(M.wood, u, -H + 2.16, 0.4, 1.44, 0.07, 0.5);
  for (const du of [-0.74, 0.74]) {
    box(M.wood, u + du, -H + 0.09, 0.6, 0.09, 0.11, 1.2);
    box(M.wood, u + du, -H + 2.16, 0.37, 0.09, 0.09, 0.74);
    box(M.darkWood, u + du, -H + 1.12, 0.33, 0.06, 2.0, 0.2);
  }
  box(M.cloth, u, -H + 1.12, 0.46, 1.36, 2.0, 0.2);
  for (const du of [-0.33, 0.34]) {
    const p = box(M.cloth, u + du, -H + 0.42, 0.63, 0.58, 0.4, 0.15);
    p.rotation.y = du * 0.35;
  }
  box(M.blanket, u - 0.03, -H + 1.52, 0.58, 1.42, 1.2, 0.07).rotation.y = 0.04;
  box(M.blanket, u - 0.72, -H + 1.5, 0.38, 0.05, 0.9, 0.42);
  for (let i = 0; i < 9; i++) box(M.blanket, u - 0.5 + Math.random(), -H + 1 + Math.random() * 0.9, 0.62, 0.35, 0.09, 0.05).rotation.y = Math.random() * 3;
  solids.push({ x0: -(ROOM.inner + u + 0.79), x1: -(ROOM.inner + u - 0.79), z0: ROOM.z + H - 2.22, z1: ROOM.z + H });

  // tủ đầu giường và bàn nhỏ
  box(M.darkWood, 2.2, -H + 0.25, 0.33, 0.46, 0.44, 0.66, { solid: true });
  box(M.wood, 2.2, -H + 0.25, 0.68, 0.52, 0.5, 0.04);
  box(M.hole, 2.2, -H + 0.475, 0.4, 0.36, 0.005, 0.2);
  box(M.blanket, 2.17, -H + 0.25, 0.73, 0.2, 0.27, 0.05);
  box(M.darkWood, 1.7, H - 0.3, 0.74, 0.9, 0.54, 0.05);
  for (const a of [-0.4, 0.4]) for (const b of [-0.22, 0.22]) box(M.darkWood, 1.7 + a, H - 0.3 + b, 0.36, 0.06, 0.06, 0.72);
  solids.push({ x0: -(ROOM.inner + 2.15), x1: -(ROOM.inner + 1.25), z0: ROOM.z - H, z1: ROOM.z - H + 0.57 });
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.09, 0.07, 20), mat(0x8a7444, { metalness: 0.5, roughness: 0.45 }));
  const [bx, bz] = xz(1.55, H - 0.3);
  bowl.position.set(bx, 0.8, bz);
  group.add(bowl);

  // tranh cũ, công tắc, máy lạnh
  const artMap = load("tranh.webp");
  const art = mat(0xffffff, { map: artMap, emissive: 0xffffff, emissiveMap: artMap, emissiveIntensity: 0.6 });
  box(art, 2.75, -H + 0.04, 1.85, 0.52, 0.03, 0.58);
  box(art, 3.4, -H + 0.04, 1.72, 0.4, 0.02, 0.42).rotation.z = -0.07;
  box(M.white, 1.85, -H + 0.03, 1.1, 0.18, 0.02, 0.11);
  box(M.white, 0.9, -H + 0.14, 2.58, 0.86, 0.22, 0.28);
  box(M.hole, 0.9, -H + 0.255, 2.48, 0.72, 0.005, 0.04);

  // trần thủng, ván gãy
  for (const [a, b, du, dv] of [[2.6, -0.9, 0.9, 1.3], [1.4, 0.7, 0.6, 0.7], [3.3, 0.4, 0.5, 0.9]]) {
    box(M.hole, a, b, 2.985, du, dv, 0.006, { cast: false });
    for (let i = -1; i <= 1; i += 2) box(M.darkWood, a + i * du / 4, b, 2.965, 0.06, dv * 1.1, 0.04, { cast: false }).rotation.y = i * 0.12;
  }
  const wire = box(M.hole, 2.2, -0.3, 2.75, 0.012, 0.012, 0.5);
  wire.rotation.x = 0.15;
  for (let i = 0; i < 38; i++) {
    const side = i % 2 ? 1 : -1;
    const p = box(i % 4 ? M.darkWood : M.rubble, 0.35 + Math.random() * 3.5, side * (0.9 + Math.random() * 1.4), 0.015 + Math.random() * 0.03,
      0.04 + Math.random() * 0.1, 0.15 + Math.random() * 0.55, 0.02);
    p.rotation.y = Math.random() * 3;
  }

  // nắng xiên qua cửa sổ, đổ bóng khung cửa xuống sàn
  const sun = new THREE.SpotLight(0xfff0d6, 0, 14, 0.5, 0.45, 1.1);
  const [sx, sz] = xz(D + 2.0, 2.3);
  sun.position.set(sx, 3.9, sz);
  const [tx, tz] = xz(1.9, -0.5);
  sun.target.position.set(tx, 0, tz);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0008;
  const fill = new THREE.PointLight(0x9fb4cc, 0, 7, 1.4);
  const [fx, fz] = xz(3.1, 0.9);
  fill.position.set(fx, 2.1, fz);
  scene.add(sun, sun.target, fill);

  return {
    group,
    solids,
    show(visible) {
      group.visible = visible;
      sun.intensity = visible ? 75 : 0;
      fill.intensity = visible ? 3.5 : 0;
      renderer.shadowMap.needsUpdate = true;
    }
  };
}
