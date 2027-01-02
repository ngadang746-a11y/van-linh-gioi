import { LAWS, MATERIALS, COMBOS, PRINCIPLES } from "../laws/Rules.js";
import { PUZZLES, ZONES } from "../missions/Puzzles.js";
import { fresh } from "../core/SaveSystem.js";

// Xin toàn màn hình và khóa ngang; máy nào không hỗ trợ (iPhone) thì người chơi tự xoay.
async function landscape() {
  if (!matchMedia("(pointer:coarse)").matches) return;
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
    await screen.orientation.lock("landscape");
  } catch {}
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const item = (title, sub = "") => `<div class="item"><b>${title}</b>${sub ? "<br>" + sub : ""}</div>`;

export class Menu {
  constructor(game) {
    this.game = game;
    this.overlay = document.getElementById("overlay");
    this.panel = document.getElementById("panel");
    this.panel.addEventListener("click", e => {
      const b = e.target.closest("button[data-go]");
      if (b) this.go(b.dataset.go, b.dataset.arg);
    });
  }
  show(html) { this.overlay.hidden = false; this.panel.innerHTML = html; this.panel.scrollTop = 0; }
  hide() { this.overlay.hidden = true; }
  button(label, go, arg = "") { return `<button data-go="${go}" data-arg="${arg}">${label}</button>`; }
  splash() {
    this.show(`<h1>VẠN GIỚI</h1><p>THE INFINITE REALMS</p><p><i>“Mọi quy luật đều có thể bị thay đổi.”</i></p>${this.button("BẮT ĐẦU", "main")}<p>Phiên bản 0.1</p>`);
  }
  main() {
    const d = this.game.data, level = 1 + Math.floor((d.solved.length * 50 + Object.keys(d.combos).length * 40 + d.relics.length * 30) / 100);
    const pages = [["map", "Bản đồ"], ["bag", "Kho vật phẩm"], ["laws", "Quy luật"], ["journal", "Nhật ký"], ["quests", "Nhiệm vụ"], ["awards", "Thành tựu"], ["settings", "Cài đặt"]];
    this.show(`<h1>VẠN GIỚI</h1><p>${esc(d.name)} • Cấp khám phá ${level}</p>${this.button(d.solved.length ? "▶ CHƠI TIẾP" : "▶ VÀO VÙNG KHỞI NGUYÊN", "play")}<div class="grid">${pages.map(([g, l]) => this.button(l, g)).join("")}</div>`);
  }
  go(page, arg) {
    const g = this.game, d = g.data, back = this.button("← Quay lại", "main");
    const page_ = (title, body) => this.show(`<h2>${title}</h2>${body}${back}`);
    if (page === "main") { landscape(); this.main(); }
    if (page === "splash") this.splash();
    if (page === "play") { landscape(); g.play(); }
    if (page === "travel") { g.travel(Number(arg)); g.play(); }
    if (page === "map") page_("Bản đồ thế giới", ZONES.map((z, i) => g.unlocked(i) ? this.button(`${z.name} (${PUZZLES.filter((p, k) => p.zone === i && d.solved.includes(k)).length}/${PUZZLES.filter(p => p.zone === i).length})`, "travel", i) : item("🔒 " + z.name)).join("") + item("🔒 Thành phố Phân Mảnh", "Giai đoạn sau") + item("🔒 Vùng Hư Vô", "Giai đoạn sau"));
    if (page === "bag") page_("Kho vật phẩm", (d.laws.map(l => item("Mảnh " + LAWS[l].name)).join("") || item("Chưa có mảnh quy luật")) + item(`Di vật: ${d.relics.length}/3`, "Giấu ở góc trái một số phòng; dùng Ánh sáng hoặc Âm thanh."));
    if (page === "laws") page_("Sổ quy tắc", PRINCIPLES.map((p, i) => item(`${i + 1}.`, p)).join("") + Object.entries(LAWS).map(([k, l]) => item(`${l.name}${d.laws.includes(k) ? "" : " 🔒"}`, `${l.info} Tốn ${l.cost} năng lượng, kéo dài ${l.time}s.`)).join("") + Object.values(MATERIALS).map(m => item(m.name, "Phản ứng với: " + m.accepts.map(a => LAWS[a].name).join(", "))).join("") + "<h2>Trang bị</h2>" + d.laws.map(l => this.button("Dùng " + LAWS[l].name, "equip", l)).join(""));
    if (page === "equip") { g.law = arg; g.play(); }
    if (page === "journal") page_("Nhật ký khám phá", `<p>Tổ hợp: ${Object.keys(d.combos).length}/${COMBOS.length}</p>` + COMBOS.map(c => { const f = d.combos[c.id]; return f ? item(c.name, `${LAWS[c.a].name} + ${LAWS[c.b].name}: ${c.info}<br><small>${esc(f.who)} • ${esc(f.zone)} • ${esc(f.at)}</small>`) : item("???", `${LAWS[c.a].name} + ?`); }).join(""));
    if (page === "quests") page_("Nhiệm vụ", PUZZLES.map((p, i) => item(`${d.solved.includes(i) ? "✓" : "○"} ${i + 1}. ${p.name}`, `${ZONES[p.zone].name}${d.records[i] ? " • kỷ lục " + Number(d.records[i]).toFixed(1) + "s" : ""}`)).join(""));
    if (page === "awards") {
      const list = [["Tỉnh giấc", "Giải câu đố đầu tiên", d.solved.length >= 1], ["Người viết luật", "Có đủ 5 quy luật", d.laws.length >= 5], ["Nhà giả kim thực tại", "Tìm đủ 5 tổ hợp", Object.keys(d.combos).length >= 5], ["Kẻ nhìn thấu", "Tìm đủ 3 di vật", d.relics.length >= 3], ["Chủ nhân Vạn Giới", "Giải hết 12 câu đố", d.solved.length >= PUZZLES.length]];
      page_("Thành tựu", list.map(([n, s, ok]) => item(`${ok ? "🏆" : "🔒"} ${n}`, s)).join(""));
    }
    if (page === "settings") {
      page_("Cài đặt", `<p>Tên nhân vật</p><input id="nameBox" maxlength="20" value="${esc(d.name)}">` + this.button("Lưu tên", "rename") + this.button(`Âm thanh: ${d.sound ? "Bật" : "Tắt"}`, "sound") + this.button(`Độ nhạy nhìn: ${d.sense}x`, "sense") + this.button(`Đồ họa: ${d.quality === "low" ? "Mượt (máy yếu)" : "Nét cao"}`, "quality") + this.button("Xóa tiến trình", "ask"));
    }
    if (page === "rename") { d.name = document.getElementById("nameBox").value.trim() || "Lữ khách"; g.save(); this.main(); }
    if (page === "sound") { d.sound = !d.sound; g.save(); this.go("settings"); }
    if (page === "quality") { d.quality = d.quality === "low" ? "high" : "low"; g.save(); g.setQuality(); this.go("settings"); }
    if (page === "sense") { d.sense = d.sense >= 2 ? 0.5 : d.sense + 0.5; g.save(); this.go("settings"); }
    if (page === "ask") page_("Xóa toàn bộ tiến trình?", this.button("Xóa hẳn", "wipe"));
    if (page === "wipe") { g.restart(fresh()); this.main(); }
  }
}
