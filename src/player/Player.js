import * as THREE from "three";
import { GRAVITY, box, moveAxis } from "../core/Physics.js";

export class Player {
  constructor() {
    this.pos = new THREE.Vector3();
    this.w = 0.7; this.h = 1.7; this.d = 0.7;
    this.vy = 0; this.yaw = 0; this.pitch = 0; this.onGround = false; this.energy = 100;
  }
  get box() { return box(this.pos.x, this.pos.y, this.pos.z, this.w, this.h, this.d); }
  direction() { return new THREE.Vector3(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch)); }
  teleport(p) { this.pos.set(p.x, p.y, p.z); this.vy = 0; this.yaw = 0; this.pitch = 0; }
  update(dt, input, world) {
    const speed = input.run ? 7.5 : 4.8;
    let { x, z } = input;
    const len = Math.hypot(x, z);
    if (len > 1) { x /= len; z /= len; }
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    const move = { x: (x * cos + z * sin) * speed * dt, z: (z * cos - x * sin) * speed * dt };
    const solids = world.solids();
    this.pushing = false;
    for (const a of ["x", "z"]) {
      const before = this.pos[a];
      const hit = moveAxis(this.pos, this, a, move[a], solids);
      // đẩy thùng gỗ nếu phía sau nó còn chỗ
      if (hit?.kind === "crate" && !hit.has("time", "echoforce")) {
        const push = move[a] * 0.6, old = hit.pos[a];
        this.pushing = true;
        if (!moveAxis(hit.pos, hit, a, push, world.solids(hit))) this.pos[a] = before + (hit.pos[a] - old);
      }
    }
    if (input.jump && this.onGround) this.vy = 7;
    input.jump = false;
    this.vy = Math.max(this.vy - GRAVITY * dt, -20);
    const falling = this.vy <= 0;
    const hitY = moveAxis(this.pos, this, "y", this.vy * dt, solids);
    this.onGround = !!hitY && falling;
    if (hitY) this.vy = 0;
  }
}
