// Dữ liệu khu vực và câu đố. Thêm câu đố mới chỉ cần thêm một mục vào đây.
export const ZONES = [
  { tier: "Cấp 1 • Dễ", name: "Vùng Khởi Nguyên", sky: 0x9fc4e8, floor: 0x5d8a55, wall: 0x7d8478 },
  { tier: "Cấp 2 • Vừa", name: "Vực Đảo Ngược",    sky: 0x3b2f66, floor: 0x77708f, wall: 0x4d466b },
  { tier: "Cấp 3 • Khó", name: "Rừng Ký Ức",       sky: 0x1f4a44, floor: 0x35674a, wall: 0x35503f },
  { tier: "Cấp 4 • Rất khó", name: "Lò Rèn Quy Luật", sky: 0xc98a5a, floor: 0x7a5a48, wall: 0x8a6a5c },
  { tier: "Cấp 5 • Bậc thầy", name: "Đỉnh Hư Không",  sky: 0x161a3a, floor: 0x4a4f78, wall: 0x3a3f68 }
];

export const PUZZLES = [
  { zone: 0, type: "crate",   name: "Sức nặng đầu tiên", hint: "Đi vào thùng gỗ để đẩy nó lên tấm đá phát sáng." },
  { zone: 0, type: "crystal", name: "Tiếng vang pha lê", give: "sound",   hint: "Nhặt mảnh Âm thanh, nhắm vào tường pha lê rồi bấm Năng lực." },
  { zone: 0, type: "vine",    name: "Rèm dây leo",       give: "light",   hint: "Dây leo cháy dưới Ánh sáng. Bấm Quy luật để đổi." },
  { zone: 0, type: "slab",    name: "Cửa đá nặng",       give: "gravity", hint: "Dùng Trọng lực lên cửa đá rồi đi qua khi nó nổi." },
  { zone: 1, type: "bridge",  name: "Phiến đá chìm",     hint: "Phiến đá dưới vực có thể nổi lên làm cầu." },
  { zone: 1, type: "mover",   name: "Cầu trôi",          give: "time",    hint: "Đợi cầu trôi tới giữa rồi dùng Thời gian để giữ lại." },
  { zone: 1, type: "water",   name: "Dòng nước sâu",     give: "shadow",  hint: "Bóng tối rút nhiệt: nước đóng thành băng." },
  { zone: 1, type: "veil",    name: "Màn quang",         hint: "Màn ánh sáng đặc sẽ rỗng đi trong Bóng tối." },
  { zone: 1, type: "step",    name: "Bậc thang hư không", hint: "Dùng Trọng lực rồi Thời gian lên phiến đá dưới chân bục: nó treo thành bậc." },
  { zone: 2, type: "echo2",   name: "Hai công tắc",      hint: "Bấm Ghi ký ức, đi lên tấm thứ nhất, bấm Phát. Bản sao sẽ lặp lại, bạn đến tấm thứ hai." },
  { zone: 2, type: "echo3",   name: "Ba dấu chân",       hint: "Tạo hai bản sao cho hai tấm, tự đứng lên tấm thứ ba." },
  { zone: 2, type: "secret3", name: "Ký ức bị giấu",     hint: "Một tấm bị ẩn: dùng Ánh sáng. Một tấm chịu thùng gỗ, một tấm cho bản sao, một tấm cho bạn." }
  ,
  { zone: 3, type: "double",  name: "Hai lớp chắn",   hint: "Pha lê vỡ vì Âm thanh, dây leo cháy vì Ánh sáng. Đổi quy luật đúng lúc." },
  { zone: 3, type: "bridgeveil", name: "Cầu đá và màn quang", hint: "Nâng phiến đá bằng Trọng lực, sang bờ rồi làm rỗng màn bằng Bóng tối." },
  { zone: 3, type: "icecrystal", name: "Băng và pha lê", hint: "Đóng băng dòng nước, sang bờ kia rồi phá tường pha lê." },
  { zone: 3, type: "movervine", name: "Cầu trôi rậm rạp", hint: "Giữ cầu bằng Thời gian, rồi đốt rèm dây leo." },
  { zone: 4, type: "rush",    name: "Chạy đua sụp đổ", limit: 30, hint: "30 giây: phá pha lê, nâng cửa đá và lao qua." },
  { zone: 4, type: "echo3",   name: "Ba dấu chân gấp rút", limit: 60, hint: "60 giây: hai bản sao và chính bạn trên ba tấm." },
  { zone: 4, type: "icevine", name: "Băng mỏng", limit: 20, hint: "20 giây: đóng băng, vượt sông và đốt dây leo." },
  { zone: 4, type: "final",   name: "Thử thách bậc thầy", limit: 100, hint: "100 giây: phá pha lê, tìm tấm ẩn, dùng hai bản sao." }
];
// Chỉ tiêu chấm sao: thời gian (giây) và số lần dùng năng lực.
const PAR = [[20,0],[20,1],[20,1],[25,1],[25,1],[35,1],[25,1],[25,1],[35,2],[45,0],[60,0],[70,1],[30,2],[30,2],[30,2],[35,2],[20,2],[45,0],[15,2],[70,2]];
PAR.forEach(([time, casts], i) => Object.assign(PUZZLES[i], { par: time, casts }));
export const LENGTH = 18;
