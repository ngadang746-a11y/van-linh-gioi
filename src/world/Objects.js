import * as THREE from "three";
import { bodyBox } from "../core/Physics.js";
import { surface, scaleUV } from "./Textures.js";

export const makeMaterial = (color, glow = 0.08, opacity = 1) => new THREE.MeshStandardMaterial({
  color, emissive: color, emissiveIntensity: glow, flatShading: true, roughness: 0.85,
  transparent: opacity < 1, opacity
});

export class Thing {
  constructor({ x, y, z, w, h, d, color, kind, material = null, solid = true, ...extra }) {
    Object.assign(this, { w, h, d, color, kind, material, solid }, extra);
    this.pos = new THREE.Vector3(x, y, z);
    this.home = this.pos.clone();
    this.orig = { kind, material, solid };
    const see = kind === "water" || kind === "veil" || material === "crystal";
    this.mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), makeMaterial(color, kind === "plate" ? 0.5 : 0.08, see ? 0.65 : 1));
    this.mesh.userData.thing = this;
    const look = kind === "floor" ? "floor" : kind === "crate" || kind === "gate" ? "wood"
      : kind === "wall" || material === "stone" ? "wall" : null;
    if (look) {
      const { map, normalMap } = surface(look);
      const mat = this.mesh.material;
      Object.assign(mat, { map, normalMap, flatShading: false, emissiveIntensity: 0, roughness: 0.92 });
      mat.normalScale.set(1, 1);
      // ảnh đã có màu sẵn, chỉ pha nhẹ màu riêng của khu vực
      if (look !== "floor") mat.color.lerp(new THREE.Color(0xffffff), look === "wood" ? 1 : kind === "wall" ? 0.6 : 0.2);
      else mat.color.lerp(new THREE.Color(0xffffff), 0.15);
      // giữ màu gốc để khi đặt lại vật không bị đổi màu
      this.tint = mat.color.getHex();
      if (look !== "wood") scaleUV(this.mesh.geometry, w, h, d, 3);
    }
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
