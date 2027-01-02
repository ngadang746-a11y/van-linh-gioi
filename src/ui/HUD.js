import { LAWS } from "../laws/Rules.js";
import { PUZZLES, ZONES } from "../missions/Puzzles.js";

export class HUD {
  constructor(game) {
    this.game = game;
    this.el = id => document.getElementById(id);
    this.timer = 0;
  }
  toast(text, time = 4) { this.el("toast").textContent = text; this.timer = time; }
  update(dt) {
    const g = this.game, i = g.current();
    this.timer -= dt;
    if (this.timer <= 0) this.el("toast").textContent = "";
    const p = PUZZLES[i];
    const done = g.data.solved.includes(i);
    const clock = p.limit && (!done || g.replay === i) ? `  ⏱ ${Math.max(0, Math.ceil(p.limit - g.spent))}s` : "";
    this.el("area").textContent = `${ZONES[p.zone].tier} • ${ZONES[p.zone].name}\n${done ? "✓ " : ""}${i + 1}/${PUZZLES.length}: ${p.name}${clock}`;
    this.el("lawBtn").textContent = g.law ? "⟳ " + LAWS[g.law].name : "Chưa có quy luật";
    this.el("echoBtn").textContent = g.echoes.recording ? "▶ Phát" : "● Ghi ký ức";
    this.el("echoBtn").classList.toggle("on", g.echoes.recording);
    this.el("energy").firstElementChild.style.width = g.player.energy + "%";
    this.el("cross").classList.toggle("on", !!g.target());
    this.map(this.el("minimap"), i);
  }
  map(canvas, i) {
    const g = this.game, c = canvas.getContext("2d"), zone = PUZZLES[i].zone, ox = zone * 100;
    const px = x => 55 + (x - ox) * 3.4, pz = z => 70 + (z - g.player.pos.z) * 3.4;
    c.clearRect(0, 0, 110, 110);
    for (const t of g.world.all()) {
      if (Math.abs(t.pos.x - ox) > 20 || !t.mesh.visible || t.kind === "floor") continue;
      c.fillStyle = t.kind === "wall" ? "#889" : "#" + t.color.toString(16).padStart(6, "0");
      c.fillRect(px(t.pos.x - t.w / 2), pz(t.pos.z - t.d / 2), t.w * 3.4, Math.max(2, t.d * 3.4));
    }
    c.fillStyle = "#fff";
    c.beginPath(); c.arc(px(g.player.pos.x), pz(g.player.pos.z), 3.5, 0, 7); c.fill();
    c.strokeStyle = "#fff"; c.beginPath(); c.moveTo(px(g.player.pos.x), pz(g.player.pos.z));
    c.lineTo(px(g.player.pos.x) - Math.sin(g.player.yaw) * 10, pz(g.player.pos.z) - Math.cos(g.player.yaw) * 10); c.stroke();
  }
}
