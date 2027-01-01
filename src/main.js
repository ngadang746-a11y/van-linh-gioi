import { Game } from "./core/Game.js";

try {
  const game = new Game(document.getElementById("scene"));
  window.VG = game; // tiện kiểm tra và gỡ lỗi
  let last = performance.now();
  const loop = now => {
    requestAnimationFrame(loop);
    game.frame(Math.min((now - last) / 1000, 0.05));
    last = now;
  };
  requestAnimationFrame(loop);
} catch (error) {
  console.error(error);
  document.getElementById("panel").textContent = "Thiết bị không mở được đồ họa 3D.";
}
