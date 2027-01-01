// Dữ liệu khu vực và câu đố. Thêm câu đố mới chỉ cần thêm một mục vào đây.
export const ZONES = [
  { name: "Vùng Khởi Nguyên", sky: 0x9fc4e8, floor: 0x5d8a55, wall: 0x7d8478 },
  { name: "Vực Đảo Ngược",    sky: 0x3b2f66, floor: 0x77708f, wall: 0x4d466b },
  { name: "Rừng Ký Ức",       sky: 0x1f4a44, floor: 0x35674a, wall: 0x35503f }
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
];
export const LENGTH = 18;
