// Góc cài đặt: độ mượt, nút điều khiển, âm thanh.
const MOVABLE = ["joystick", "lawBtn", "castBtn", "echoBtn", "useBtn", "runBtn", "jumpBtn"];
export const defaultUI = () => ({ size: 100, opacity: 90, swap: false, pos: {} });

const $ = id => document.getElementById(id);
const slider = (key, label, value, min, max, unit = "%") =>
  `<label class="row"><span>${label}: <b id="v-${key}">${value}${unit}</b></span><input type="range" data-set="${key}" data-unit="${unit}" min="${min}" max="${max}" step="5" value="${value}"></label>`;
const choice = (b, go, options, current) => `<div class="choices">${options.map(([v, l]) => b(l, go, v).replace("<button", `<button class="${String(v) === String(current) ? "sel" : ""}"`)).join("")}</div>`;

// Áp dụng kích thước, độ mờ, vị trí đã lưu lên các nút.
export function applyUI(data) {
  const ui = data.ui;
  $("hud").classList.toggle("swap", ui.swap);
  $("hud").style.setProperty("--ui", ui.size / 100);
  for (const id of MOVABLE) {
    const el = $(id), p = ui.pos[id];
    el.style.opacity = ui.opacity / 100;
    el.style.translate = p ? `${p.x * innerWidth}px ${p.y * innerHeight}px` : "";
  }
}

// Mỗi thẻ vừa gọn một màn hình, không phải cuộn nhiều.
const TABS = [["smooth", "Độ mượt"], ["keys", "Nút bấm"], ["sound", "Âm thanh"], ["other", "Khác"]];
export function settingsPage(game, button, tab) {
  const d = game.data;
  const pages = {
    smooth: () => `${choice(button, "quality", [["low", "Mượt"], ["mid", "Cân bằng"], ["high", "Nét cao"]], d.quality)}
      ${choice(button, "fps", [[30, "30 FPS"], [60, "60 FPS"]], d.fps)}
      ${button(`Hiện số khung hình: ${d.showFps ? "Bật" : "Tắt"}`, "showFps")}`,
    keys: () => `${button("✥ Kéo thả vị trí nút", "layout")}
      ${slider("size", "Kích thước", d.ui.size, 70, 135)}
      ${slider("opacity", "Độ rõ", d.ui.opacity, 30, 100)}
      ${slider("sense", "Độ nhạy nhìn", Math.round(d.sense * 100), 30, 250)}
      ${button(`Cần di chuyển: ${d.ui.swap ? "bên phải" : "bên trái"}`, "swap")}
      ${button("Đặt lại nút mặc định", "uiReset")}`,
    sound: () => `${button(`Âm thanh: ${d.sound ? "Bật" : "Tắt"}`, "sound")}
      ${slider("volume", "Hiệu ứng", d.volume, 0, 100)}
      ${slider("music", "Nhạc nền", d.music, 0, 100)}
      ${button("▶ Nghe thử", "test")}`,
    other: () => `<p>Tên nhân vật</p><input id="nameBox" maxlength="20">
      ${button("Lưu tên", "rename")}
      ${button("Xóa tiến trình", "ask")}`
  };
  const bar = TABS.map(([id, label]) => button(label, "tab", id).replace("<button", `<button class="${id === tab ? "sel" : ""}"`)).join("");
  return `<h2>⚙ Cài đặt</h2><div class="tabs">${bar}</div>${pages[tab]()}`;
}

// Thanh trượt thay đổi tức thì.
export function onSlider(game, input) {
  const d = game.data, key = input.dataset.set, value = Number(input.value);
  if (key === "size" || key === "opacity") { d.ui[key] = value; applyUI(d); }
  else if (key === "sense") d.sense = value / 100;
  else d[key] = value;
  $("v-" + key).textContent = value + input.dataset.unit;
  game.audio.refresh();
  game.save();
}

// Chế độ kéo thả: chặn thao tác chơi, cho phép di chuyển từng nút.
export function setupLayoutEditor(game) {
  const hud = $("hud");
  let drag = null;
  hud.addEventListener("pointerdown", e => {
    if (!game.editing || e.target.closest("#editBar")) return;
    e.stopPropagation();
    e.preventDefault();
    const el = e.target.closest(MOVABLE.map(id => "#" + id).join(","));
    if (!el) return;
    const p = game.data.ui.pos[el.id] ?? { x: 0, y: 0 };
    drag = { el, id: e.pointerId, x: e.clientX, y: e.clientY, from: p, rect: el.getBoundingClientRect() };
    el.setPointerCapture(e.pointerId);
  }, true);
  hud.addEventListener("pointermove", e => {
    if (!drag || e.pointerId !== drag.id) return;
    // giữ nút luôn nằm trong màn hình
    const r = drag.rect;
    const dx = Math.max(-r.left, Math.min(innerWidth - r.right, e.clientX - drag.x));
    const dy = Math.max(-r.top, Math.min(innerHeight - r.bottom, e.clientY - drag.y));
    game.data.ui.pos[drag.el.id] = { x: drag.from.x + dx / innerWidth, y: drag.from.y + dy / innerHeight };
    applyUI(game.data);
  });
  for (const type of ["pointerup", "pointercancel"]) hud.addEventListener(type, () => { if (drag) game.save(); drag = null; });
  $("editDone").addEventListener("click", () => game.endLayout());
  $("editReset").addEventListener("click", () => { game.data.ui.pos = {}; applyUI(game.data); game.save(); });
  addEventListener("resize", () => applyUI(game.data));
}
