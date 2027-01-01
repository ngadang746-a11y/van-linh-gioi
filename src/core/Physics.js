// Va chạm hộp (AABB) dùng chung cho người chơi và vật thể.
export const GRAVITY = 18;
export const box = (x, y, z, w, h, d) => ({ x0: x - w / 2, x1: x + w / 2, y0: y, y1: y + h, z0: z - d / 2, z1: z + d / 2 });
export const bodyBox = o => box(o.pos.x, o.pos.y, o.pos.z, o.w, o.h, o.d);
export const overlap = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0 && a.z0 < b.z1 && a.z1 > b.z0;

// Di chuyển theo một trục; chạm vật cản thì dừng sát mặt. Trả về vật đã chạm.
export function moveAxis(pos, size, axis, amount, solids) {
  if (!amount) return null;
  pos[axis] += amount;
  let hit = null;
  for (const s of solids) {
    const me = box(pos.x, pos.y, pos.z, size.w, size.h, size.d);
    if (!overlap(me, s.box)) continue;
    const b = s.box;
    if (axis === "y") pos.y = amount < 0 ? b.y1 : b.y0 - size.h;
    else {
      const half = (axis === "x" ? size.w : size.d) / 2;
      pos[axis] = amount > 0 ? b[axis + "0"] - half - 0.001 : b[axis + "1"] + half + 0.001;
    }
    hit = s;
  }
  return hit;
}
