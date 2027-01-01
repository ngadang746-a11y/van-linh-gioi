import * as THREE from "three";
import { makeMaterial } from "../world/Objects.js";

const MAX_ECHOES = 2, MAX_RECORD = 20, STAY = 30;

// Ghi lại đường đi rồi tạo bản sao tái hiện đúng hành động đó.
export class EchoSystem {
  constructor(scene) { this.scene = scene; this.echoes = []; this.path = null; this.time = 0; }
  get recording() { return this.path !== null; }
  toggle(player) {
    if (!this.recording) { this.path = [[0, player.pos.clone()]]; this.time = 0; return "Đang ghi ký ức… đi tới công tắc rồi bấm Phát."; }
    this.path.push([this.time, player.pos.clone()]);
    if (this.echoes.length >= MAX_ECHOES) this.remove(0);
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 1, 3, 8), makeMaterial(0x7fffd4, 0.6, 0.5));
    this.scene.add(mesh);
    this.echoes.push({ mesh, path: this.path, t: 0, pos: this.path[0][1].clone() });
    this.path = null;
    return `Bản sao đang tái hiện (${this.echoes.length}/${MAX_ECHOES}).`;
  }
  remove(i) { this.scene.remove(this.echoes[i].mesh); this.echoes.splice(i, 1); }
  clear() { while (this.echoes.length) this.remove(0); this.path = null; }
  update(dt, player) {
    if (this.recording) {
      this.time += dt;
      this.path.push([this.time, player.pos.clone()]);
      if (this.time >= MAX_RECORD) return this.toggle(player);
    }
    for (let i = this.echoes.length - 1; i >= 0; i--) {
      const e = this.echoes[i];
      e.t += dt;
      const end = e.path[e.path.length - 1][0];
      const frame = e.path.find(f => f[0] >= e.t) ?? e.path[e.path.length - 1];
      e.pos.copy(frame[1]);
      e.mesh.position.set(e.pos.x, e.pos.y + 0.85, e.pos.z);
      if (e.t > end + STAY) this.remove(i);
    }
  }
}
