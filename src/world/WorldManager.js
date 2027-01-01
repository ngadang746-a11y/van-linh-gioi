import * as THREE from "three";
import { PUZZLES, ZONES, LENGTH } from "../missions/Puzzles.js";
import { Thing, makeMaterial } from "./Objects.js";

// Mỗi khu vực là một hành lang chạy theo trục -z, cách nhau 100 mét theo trục x.
export const zoneX = z => z * 100;
export const firstOfZone = z => PUZZLES.findIndex(p => p.zone === z);
export const countOfZone = z => PUZZLES.filter(p => p.zone === z).length;
export const startZ = i => -LENGTH * (i - firstOfZone(PUZZLES[i].zone));
export const checkpoint = i => ({ x: zoneX(PUZZLES[i].zone), y: 0, z: startZ(i) - 1.5 });

export class WorldManager {
  constructor(scene) {
    this.scene = scene;
    this.fixed = [];
    this.segments = PUZZLES.map(() => []);
    this.portals = [];
    this.shards = [];
    ZONES.forEach((zone, z) => this.buildShell(zone, z));
    PUZZLES.forEach((_, i) => this.buildPuzzle(i));
  }
  add(list, opts) {
    const t = new Thing(opts);
    this.scene.add(t.mesh);
    list.push(t);
    return t;
  }
  buildShell(zone, z) {
    const x = zoneX(z), n = countOfZone(z), total = n * LENGTH + 10;
    const first = firstOfZone(z);
    const wall = (wx, wz, w, h, d, y = 0) => this.add(this.fixed, { x: wx, y, z: wz, w, h, d, color: zone.wall, kind: "wall" });
    const floor = (a, b) => this.add(this.fixed, { x, y: -1, z: (a + b) / 2, w: 12, h: 1, d: a - b, color: zone.floor, kind: "floor" });
    wall(x - 6.5, 5 - total / 2, 1, 8, total);
    wall(x + 6.5, 5 - total / 2, 1, 8, total);
    wall(x, 5.5, 14, 8, 1);
    floor(5, 0);
    for (let k = 0; k < n; k++) {
      const a = -k * LENGTH, p = PUZZLES[first + k];
      if (["bridge", "mover", "water"].includes(p.type)) { floor(a, a - 5); floor(a - 14, a - LENGTH); }
      else floor(a, a - LENGTH);
    }
    floor(-n * LENGTH, -n * LENGTH - 5);
    wall(x, -n * LENGTH - 5.5, 14, 8, 1);
    const portal = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.18, 8, 24), makeMaterial(0x7fffd4, 0.9));
    portal.position.set(x, 1.6, -n * LENGTH - 3.5);
    this.scene.add(portal);
    this.portals.push({ zone: z, x, z: portal.position.z, mesh: portal });
    // cây và tinh thể trang trí đặt trên tường
    for (let k = 0; k < total / 5; k++) for (const side of [-1, 1]) {
      const deco = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2 + (k % 3), 6), makeMaterial([0x2f6b40, 0x8d6fd8, 0x1f7a5c][z]));
      deco.position.set(x + side * 6.6, 9 + (k % 3) / 2, 3 - k * 5);
      this.scene.add(deco);
    }
  }
  buildPuzzle(i) {
    const p = PUZZLES[i], x = zoneX(p.zone), a = startZ(i), end = a - LENGTH + 1.5;
    const list = this.segments[i], zone = ZONES[p.zone];
    const add = o => this.add(list, o);
    const doorway = () => {
      for (const side of [-1, 1]) this.add(this.fixed, { x: x + side * 4, y: 0, z: end, w: 4, h: 8, d: 1, color: zone.wall, kind: "wall" });
      this.add(this.fixed, { x, y: 5, z: end, w: 4, h: 3, d: 1, color: zone.wall, kind: "wall" });
    };
    const door = (kind, material, color, extra = {}) => add({ x, y: 0, z: end, w: 4, h: 5, d: 0.8, kind, material, color, ...extra });
    const plate = (px, pz, hidden = false) => add({ x: x + px, y: 0, z: a + pz, w: 1.8, h: 0.08, d: 1.8, kind: "plate", color: 0xffd76a, solid: false, material: hidden ? "hidden" : null });
    const crate = (px, pz) => add({ x: x + px, y: 0, z: a + pz, w: 1.2, h: 1.2, d: 1.2, kind: "crate", material: "wood", color: 0x9a6535 });
    const gap = (o) => add({ x, z: a - 9.5, d: 9, ...o });

    if (p.type === "crate") { doorway(); const pl = plate(0, -12); crate(0, -7); door("gate", null, 0x8a7350, { plates: [pl] }); }
    if (p.type === "crystal") { doorway(); door("barrier", "crystal", 0x8fe8ff); }
    if (p.type === "vine") { doorway(); door("barrier", "vine", 0x3f7d2c); }
    if (p.type === "slab") { doorway(); door("lift", "stone", 0x77716a, { lift: 4.2 }); }
    if (p.type === "bridge") gap({ y: -4, w: 3, h: 1, kind: "lift", material: "stone", color: 0xa49cc4, lift: 3 });
    if (p.type === "mover") gap({ y: -1, w: 3, h: 1, kind: "mover", material: "stone", color: 0xc4a46a });
    if (p.type === "water") gap({ y: -1.4, w: 12, h: 1, kind: "water", material: "water", color: 0x2f8fd0, solid: false });
    if (p.type === "veil") { doorway(); door("veil", "veil", 0xfff1a0); }
    if (p.type === "step") {
      this.add(this.fixed, { x, y: 0, z: end - 0.25, w: 12, h: 2.4, d: 2.5, color: zone.wall, kind: "wall" });
      add({ x, y: -1.2, z: end + 2.2, w: 3, h: 1.2, d: 2.4, kind: "lift", material: "stone", color: 0xd8c27a, lift: 3.6, hoverAt: 1.2 });
    }
    if (p.type === "echo2") { doorway(); const pl = [plate(-4, -6), plate(4, -12)]; door("gate", null, 0x4f9a80, { plates: pl }); }
    if (p.type === "echo3") { doorway(); const pl = [plate(-4, -5), plate(4, -9), plate(-4, -13)]; door("gate", null, 0x4f9a80, { plates: pl }); }
    if (p.type === "secret3") { doorway(); const pl = [plate(-4, -6, true), plate(3, -11), plate(4, -5)]; crate(3, -7); door("gate", null, 0x4f9a80, { plates: pl }); }

    if (p.give) {
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.45), makeMaterial(0xf5d77a, 0.8));
      shard.position.set(x + 2, 1.2, a - 2.5);
      this.scene.add(shard);
      this.shards.push({ law: p.give, mesh: shard });
    }
    if ([1, 6, 10].includes(i)) { // di vật bí mật
      add({ x: x - 5, y: 0, z: a - 3, w: 0.7, h: 0.7, d: 0.7, kind: "relic", material: "hidden", color: 0xff7ad1, solid: false });
    }
  }
  all() { return [...this.fixed, ...this.segments.flat()]; }
  solids(except) { return this.all().filter(t => t !== except && t.isSolid()); }
}
