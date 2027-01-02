// Hồ sơ nhân vật: ID cố định, tên, cấp độ, mô tả
const KEY = "sinh-ton-hoso";
const $ = id => document.getElementById(id);

export function createProfile() {
  let data = {};
  try { data = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  data.id ||= "ST-" + String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e8).padStart(8, "0");
  data.name ||= "Kael";
  data.best = Math.max(2, data.best || 2);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {} };
  const level = () => data.best - 1;
  const draw = () => {
    $("pName").textContent = data.name;
    $("pLevel").textContent = level();
    $("pId").textContent = data.id;
    $("sName").value = data.name;
    $("sId").textContent = data.id;
    $("sLevel").textContent = level();
  };
  save();
  draw();
  $("profile").addEventListener("click", () => { $("sheet").hidden = false; });
  $("closeSheet").addEventListener("click", () => { $("sheet").hidden = true; $("sName").blur(); });
  $("sName").addEventListener("change", () => { data.name = $("sName").value.trim().slice(0, 16) || "Kael"; save(); draw(); });
  return {
    // lên cấp khi tới tầng cao mới
    reach(floor) {
      if (floor <= data.best) return 0;
      data.best = floor;
      save();
      draw();
      return level();
    },
    get open() { return !$("sheet").hidden; }
  };
}
