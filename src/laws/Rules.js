// MỘT bảng quy tắc duy nhất cho toàn bộ thế giới.
export const LAWS = {
  gravity: { name: "Trọng lực", color: 0xb48bff, cost: 25, time: 10, info: "Đảo trọng lực: vật nổi lên." },
  time:    { name: "Thời gian", color: 0x4fd8ff, cost: 25, time: 7,  info: "Dừng vật đúng tại chỗ." },
  sound:   { name: "Âm thanh",  color: 0xffb04f, cost: 15, time: 1,  info: "Đẩy vật gỗ, làm vỡ pha lê." },
  light:   { name: "Ánh sáng",  color: 0xfff38a, cost: 20, time: 6,  info: "Đốt dây leo, làm lộ vật ẩn." },
  shadow:  { name: "Bóng tối",  color: 0x8a5cff, cost: 20, time: 14, info: "Đóng băng nước, làm màn quang rỗng." }
};

// Mỗi vật liệu luôn phản ứng giống nhau ở mọi nơi.
export const MATERIALS = {
  stone:   { name: "Đá",         accepts: ["gravity", "time"] },
  wood:    { name: "Gỗ",         accepts: ["gravity", "time", "sound"] },
  vine:    { name: "Dây leo",    accepts: ["light"] },
  crystal: { name: "Pha lê",     accepts: ["sound", "light"] },
  water:   { name: "Nước",       accepts: ["shadow"] },
  veil:    { name: "Màn quang",  accepts: ["shadow"] },
  hidden:  { name: "Vật ẩn",     accepts: ["light", "sound"] }
};

export const COMBOS = [
  { id: "attract", a: "gravity", b: "light",  name: "Tinh hút",        time: 8,  info: "Vật phát sáng hút các thùng gỗ lại gần." },
  { id: "echoforce", a: "time",  b: "sound",  name: "Chuỗi dư âm",     time: 3,  info: "Lực bị giữ trong thời gian rồi bung ra gấp ba." },
  { id: "flux",    a: "shadow",  b: "light",  name: "Lưỡng thể",       time: 12, info: "Vật chuyển đổi giữa đặc và rỗng theo nhịp." },
  { id: "hover",   a: "gravity", b: "time",   name: "Điểm treo",       time: 18, info: "Khối đá treo lại ở tầm bước lên được." },
  { id: "resonance", a: "light", b: "sound",  name: "Cộng hưởng quang", time: 2, info: "Làm lộ mọi vật ẩn trong 25 mét." }
];

export const comboOf = (x, y) => COMBOS.find(c => (c.a === x && c.b === y) || (c.a === y && c.b === x));

export const PRINCIPLES = [
  "Mỗi vật chỉ mang một trạng thái quy luật. Quy luật mới thay thế quy luật cũ, trừ khi hai cái tạo thành tổ hợp.",
  "Mọi hiệu ứng đều có thời hạn, hết hạn thì vật trở về trạng thái gốc.",
  "Dùng quy luật tốn năng lượng, năng lượng hồi dần.",
  "Vật đang chuyển động không bao giờ đè hoặc xuyên qua người.",
  "Vật liệu giống nhau phản ứng giống nhau ở mọi khu vực."
];
