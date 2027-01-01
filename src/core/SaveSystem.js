const KEY = "van-gioi-v1";
export const fresh = () => ({ name: "Lữ khách", solved: [], laws: [], combos: {}, relics: [], records: {}, zone: 0, sound: true, sense: 1 });
export function load() {
  try { return { ...fresh(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return fresh(); }
}
export function save(data) {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {}
}
