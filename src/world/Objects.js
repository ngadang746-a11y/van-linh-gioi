import * as THREE from "three";
import { bodyBox } from "../core/Physics.js";

export const makeMaterial = (color, glow = 0.08, opacity = 1) => new THREE.MeshStandardMaterial({
  color, emissive: color, emissiveIntensity: glow, flatShading: true, roughness: 0.85,
  transparent: opacity < 1, opacity
});

// vân bề mặt vẽ bằng canvas, dùng chung theo loại và kích thước
const textures = new Map();
function texture(kind, rx, ry) {
  const key = kind + rx + "x" + ry;
  if (textures.has(key)) return textures.get(key);
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  g.fillStyle = "#e6e6e6";
  g.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = ["#fff", "#c9c9c9", "#b8b8b8"][i % 3];
    g.fillRect(Math.random() * 64, Math.random() * 64, 2 + Math.random() * 3, 2 + Math.random() * 2);
  }
  g.fillStyle = "#8d8d8d";
  if (kind === "wall") for (let y = 0; y < 64; y += 16) {
    g.fillRect(0, y, 64, 2);
    for (let x = (y % 32) / 2; x < 64; x += 32) g.fillRect(x, y, 2, 16);
  }
  if (kind === "crate") { for (let x = 0; x < 64; x += 16) g.fillRect(x, 0, 2, 64); g.fillRect(0, 0, 64, 6); g.fillRect(0, 58, 64, 6); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(rx, ry);
  textures.set(key, t);
  return t;
}

export class Thing {
  constructor({ x, y, z, w, h, d, color, kind, material = null, solid = true, ...extra }) {
    Object.assign(this, { w, h, d, color, kind, material, solid }, extra);
    this.pos = new THREE.Vector3(x, y, z);
    this.home = this.pos.clone();
    this.orig = { kind, material, solid };
    const see = kind === "water" || kind === "veil" || material === "crystal";
    this.mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), makeMaterial(color, kind === "plate" ? 0.5 : 0.08, see ? 0.65 : 1));
    this.mesh.userData.thing = this;
    const count = n => Math.max(1, Math.round(n / 3));
    if (kind === "floor") this.mesh.material.map = texture("floor", count(w), count(d));
    if (kind === "wall") this.mesh.material.map = texture("wall", count(Math.max(w, d)), count(h));
    if (kind === "crate") this.mesh.material.map = texture("crate", 1, 1);
    this.mesh.castShadow = kind !== "floor" && kind !== "plate" && !see;
    this.mesh.receiveShadow = true;
    this.reset();
  }
  reset() {
    Object.assign(this, this.orig);
    this.pos.copy(this.home);
    this.frozenWater = false;
    this.phase = undefined;
    this.pressed = false;
    this.vel = new THREE.Vector3();
    this.state = null;      // { id, t } trạng thái quy luật hiện tại
    this.gone = false;      // đã bị phá hoặc đã mở
    this.revealed = false;
    this.ghost = false;     // tạm thời rỗng
    this.clock = 0;
    this.sync();
  }
  get box() { return bodyBox(this); }
  isSolid() {
    if (this.gone || this.ghost) return false;
    if (this.kind === "water") return this.frozenWater === true;
    return this.solid;
  }
  has(...ids) { return !!this.state && ids.includes(this.state.id); }
  sync() {
    this.mesh.position.set(this.pos.x, this.pos.y + this.h / 2, this.pos.z);
    this.mesh.visible = !this.gone && (this.material !== "hidden" || this.revealed);
    this.mesh.material.opacity = this.ghost ? 0.18 : (this.kind === "water" && !this.frozenWater) || this.kind === "veil" || this.material === "crystal" ? 0.65 : 1;
    this.mesh.material.transparent = this.mesh.material.opacity < 1;
  }
}
