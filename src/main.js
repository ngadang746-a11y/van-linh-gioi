import { Game } from "./core/Game.js";

try {
  const game = new Game(document.getElementById("scene"));
  window.VG = game; // tiện kiểm tra và gỡ lỗi
  let last = performance.now(), frames = 0, since = last;
  const loop = now => {
    requestAnimationFrame(loop);
    // giới hạn 30 FPS giúp máy mát và đỡ tốn pin
    if (game.data.fps === 30 && now - last < 1000 / 30 - 2) return;
    game.frame(Math.min((now - last) / 1000, 0.05));
    last = now;
    frames++;
    if (now - since >= 1000) {
      document.getElementById("fps").textContent = game.data.showFps ? Math.round(frames * 1000 / (now - since)) + " FPS" : "";
      frames = 0;
      since = now;
    }
  };
  requestAnimationFrame(loop);
} catch (error) {
  console.error(error);
  document.getElementById("panel").textContent = "Thiết bị không mở được đồ họa 3D.";
}
