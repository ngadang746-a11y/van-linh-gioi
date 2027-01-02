import { LAWS } from "../laws/Rules.js";

// Hai bàn tay góc nhìn thứ nhất (ảnh tách nền), chuyển động theo dáng người.
// Khung ảnh gốc 2576×1448; số liệu là vị trí từng tay trong khung đó.
const LEFT = { src: "public/images/tay-trai.webp", w: 1158, h: 907 };
const RIGHT = { src: "public/images/tay-phai.webp", w: 1304, h: 1324 };
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);

export class Hands {
  constructor() {
    this.root = document.createElement("div");
    this.root.id = "hands";
    const make = (info, cls) => {
      const box = document.createElement("div");
      box.className = "hand " + cls;
      const img = new Image();
      img.src = info.src;
      img.alt = "";
      box.append(img);
      this.root.append(box);
      return box;
    };
    this.left = make(LEFT, "left");
    this.right = make(RIGHT, "right");
    this.gem = document.createElement("i");
    this.gem.className = "held";
    this.left.append(this.gem);
    this.flash = document.createElement("i");
    this.flash.className = "flash";
    this.right.append(this.flash);
    document.getElementById("scene").after(this.root);
    this.time = 0; this.pulse = 0; this.grabTime = 0; this.walk = 0; this.sway = 0; this.air = 0; this.push = 0; this.lastYaw = 0;
  }
  cast() { this.pulse = 1; }
  grab() { this.grabTime = 1; }
  set visible(v) { this.root.hidden = !v; }

  update(dt, { stride, walking, running, vy, yaw, pushing, law }) {
    this.time += dt;
    this.pulse = Math.max(0, this.pulse - dt * 3);
    this.grabTime = Math.max(0, this.grabTime - dt * 1.1);
    const k = Math.min(1, dt * 8);
    this.walk = lerp(this.walk, walking ? (running ? 1.8 : 1) : 0, k);
    this.push = lerp(this.push, pushing ? 1 : 0, k);
    this.air = lerp(this.air, Math.max(-1, Math.min(1, vy / 7)), k);
    // tay trễ theo hướng xoay người
    const turn = Math.max(-1, Math.min(1, (yaw - this.lastYaw) / Math.max(dt, 0.001) * 0.25));
    this.lastYaw = yaw;
    this.sway = lerp(this.sway, turn, Math.min(1, dt * 6));

    const H = innerHeight, breath = Math.sin(this.time * 1.7) * 0.006;
    const step = Math.sin(stride), bounce = Math.abs(Math.cos(stride));
    // với lấy đồ: đưa ra xa (0–0.4), nắm giữ, rồi thu về
    const p = 1 - this.grabTime;
    const reach = this.grabTime === 0 ? 0 : p < 0.35 ? ease(p / 0.35) : p < 0.55 ? 1 : ease(Math.max(0, 1 - (p - 0.55) / 0.45));

    const pose = (el, side) => {
      // khi đi, hai tay vung ngược pha nhau
      const swing = step * side * this.walk;
      let x = swing * 0.022 * H + this.sway * 0.05 * H;
      let y = (-swing * 0.03 + bounce * 0.02 * this.walk + breath + this.air * 0.05) * H;
      let scale = 1 + swing * 0.035;
      let angle = swing * 3.5 + side * this.walk * 0.5;
      // đẩy vật nặng: cả hai tay vươn ra, rung nhẹ
      x -= side * this.push * 0.07 * H;
      y -= this.push * (0.08 + Math.sin(this.time * 22) * 0.004) * H;
      scale -= this.push * 0.1;
      if (side < 0) {
        x += reach * innerWidth * 0.2;
        y -= reach * 0.13 * H;
        scale -= reach * 0.18;
        angle += reach * 14;
      } else {
        // bắn quy luật: giật lùi
        x += this.pulse * this.pulse * 0.035 * H;
        y += this.pulse * this.pulse * 0.025 * H;
        angle += this.pulse * this.pulse * 9;
      }
      el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${angle.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
    };
    pose(this.left, -1);
    pose(this.right, 1);

    this.gem.style.opacity = p > 0.35 && this.grabTime > 0 ? 1 : 0;
    const color = law ? "#" + LAWS[law].color.toString(16).padStart(6, "0") : "transparent";
    this.flash.style.setProperty("--c", color);
    this.flash.style.opacity = law ? Math.min(1, 0.35 + this.pulse) : 0;
    this.flash.style.transform = `scale(${1 + this.pulse * 2.5})`;
  }
}
