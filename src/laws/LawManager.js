import { LAWS, MATERIALS, comboOf } from "./Rules.js";
import { GRAVITY, box, bodyBox, overlap, moveAxis } from "../core/Physics.js";

export class LawManager {
  constructor(game) { this.game = game; }

  // Trả về true nếu vật phản ứng. Đây là cửa vào duy nhất của mọi quy luật.
  apply(thing, law, direction) {
    const g = this.game;
    const active = thing.state?.id;
    const combo = active && active !== law ? comboOf(active, law) : null;
    const accepts = thing.material && MATERIALS[thing.material].accepts.includes(law);
    if (!combo && !accepts) return false;

    if (combo) {
      thing.state = { id: combo.id, t: combo.time, dir: direction.clone() };
      if (combo.id === "resonance") this.revealAround(thing.pos, 25);
      g.discover(combo);
      return true;
    }
    if (thing.material === "hidden") { thing.revealed = true; thing.state = { id: law, t: LAWS[law].time }; g.revealed(thing); return true; }
    if (thing.material === "crystal" && law === "sound") { thing.gone = true; g.toast("Pha lê cộng hưởng rồi vỡ tan."); return true; }
    if (thing.material === "vine" && law === "light") { thing.state = { id: law, t: 1.2, burn: true }; g.toast("Dây leo bắt nhiệt và cháy…"); return true; }
    if (law === "sound") {
      thing.vel.x = direction.x * 9;
      thing.vel.z = direction.z * 9;
    }
    thing.state = { id: law, t: LAWS[law].time, dir: direction.clone() };
    return true;
  }

  revealAround(pos, radius) {
    for (const t of this.game.world.all()) if (t.material === "hidden" && t.pos.distanceTo(pos) < radius && !t.revealed) { t.revealed = true; this.game.revealed(t); }
  }

  // Vật đổi vị trí: chở người đứng trên, và không bao giờ đè hay xuyên người.
  shift(thing, x, y, z) {
    const p = this.game.player;
    const next = box(x, y, z, thing.w, thing.h, thing.d);
    if (thing.isSolid() && overlap(next, p.box)) {
      const onTop = p.pos.y >= thing.pos.y + thing.h - 0.35;
      if (!onTop) return false;
      p.pos.y = next.y1;
      p.vy = 0;
    }
    thing.pos.set(x, y, z);
    return true;
  }

  update(dt) {
    const g = this.game;
    for (const t of g.world.segments.flat()) {
      if (t.gone) { t.sync(); continue; }
      t.clock += dt;
      if (t.state) {
        t.state.t -= dt;
        if (t.state.t <= 0) {
          const old = t.state;
          t.state = null;
          if (old.burn) t.gone = true;
          if (old.id === "echoforce") { t.vel.x = old.dir.x * 20; t.vel.z = old.dir.z * 20; }
        }
      }
      const frozen = t.has("time", "echoforce");

      if (t.kind === "crate") this.crate(t, dt, frozen);
      if (t.kind === "lift" && !frozen) {
        const goal = t.has("hover") ? (t.hoverAt === undefined ? t.home.y + t.lift : t.home.y + t.hoverAt)
          : t.has("gravity", "attract") ? t.home.y + t.lift : t.home.y;
        const step = Math.max(-3 * dt, Math.min(3 * dt, goal - t.pos.y));
        if (step) this.shift(t, t.pos.x, t.pos.y + step, t.pos.z);
      }
      if (t.kind === "mover" && !frozen && !t.state) {
        t.phase = (t.phase ?? 1.2) + dt * 1.4;
        t.pos.x = t.home.x + Math.sin(t.phase) * 4.5;
      }
      if (t.kind === "water") {
        const want = t.has("shadow", "flux");
        // băng nổi lên ngang mặt sàn, tan thì hạ xuống
        t.frozenWater = want;
        t.pos.y = want ? -1 : t.home.y;
        t.mesh.material.color.set(want ? 0xcdefff : t.color);
      }
      if (t.kind === "veil") {
        const want = t.has("shadow") || (t.has("flux") && Math.floor(t.clock / 2) % 2 === 0);
        if (want) t.ghost = true;
        else if (t.ghost && !overlap(bodyBox(t), g.player.box)) t.ghost = false; // chờ người đi qua
      }
      if (t.kind === "gate" && t.plates.every(p => p.pressed)) { t.gone = true; g.toast("Cánh cửa đã mở!"); g.audio.play(520); }
      if (t.has("attract")) this.attract(t, dt);
      t.sync();
    }
  }

  crate(t, dt, frozen) {
    if (frozen) return;
    const solids = this.game.world.solids(t).concat({ box: this.game.player.box });
    if (t.has("gravity", "attract", "hover")) {
      const goal = t.home.y + (t.has("hover") ? 1.2 : 3);
      t.vel.y = Math.max(-3, Math.min(3, goal - t.pos.y));
    } else t.vel.y -= GRAVITY * dt;
    if (moveAxis(t.pos, t, "y", t.vel.y * dt, solids)) t.vel.y = 0;
    for (const a of ["x", "z"]) {
      if (moveAxis(t.pos, t, a, t.vel[a] * dt, solids)) t.vel[a] = 0;
      t.vel[a] *= Math.pow(0.04, dt);
    }
    if (t.pos.y < -10) { t.pos.copy(t.home); t.vel.set(0, 0, 0); }
  }

  attract(source, dt) {
    for (const t of this.game.world.segments.flat()) {
      if (t.kind !== "crate" || t === source || t.pos.distanceTo(source.pos) > 12) continue;
      const dx = source.pos.x - t.pos.x, dz = source.pos.z - t.pos.z, d = Math.hypot(dx, dz) || 1;
      t.vel.x += dx / d * 12 * dt;
      t.vel.z += dz / d * 12 * dt;
    }
  }
}
