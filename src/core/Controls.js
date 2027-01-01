// Cảm ứng + bàn phím + chuột, gom về một đối tượng input.
export function createControls(game) {
  const input = { x: 0, z: 0, run: false, jump: false };
  const keys = {};
  let stickX = 0, stickZ = 0, stickId = null, look = null;
  const $ = id => document.getElementById(id);
  const joystick = $("joystick"), stick = $("stick"), scene = $("scene");

  const moveStick = e => {
    const r = joystick.getBoundingClientRect(), max = r.width * 0.34;
    let dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2;
    const d = Math.hypot(dx, dy);
    if (d > max) { dx *= max / d; dy *= max / d; }
    stickX = dx / max; stickZ = dy / max;
    stick.style.transform = `translate(${dx}px,${dy}px)`;
  };
  const release = () => { stickId = null; stickX = stickZ = 0; stick.style.transform = ""; };
  joystick.addEventListener("pointerdown", e => { stickId = e.pointerId; joystick.setPointerCapture(e.pointerId); moveStick(e); });
  joystick.addEventListener("pointermove", e => { if (e.pointerId === stickId) moveStick(e); });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) joystick.addEventListener(type, release);

  scene.addEventListener("pointerdown", e => { look = { id: e.pointerId, x: e.clientX, y: e.clientY }; scene.setPointerCapture(e.pointerId); });
  scene.addEventListener("pointermove", e => {
    if (!look || e.pointerId !== look.id) return;
    const s = 0.006 * game.data.sense;
    game.player.yaw -= (e.clientX - look.x) * s;
    game.player.pitch = Math.max(-1.3, Math.min(1.3, game.player.pitch - (e.clientY - look.y) * s));
    look.x = e.clientX; look.y = e.clientY;
  });
  for (const type of ["pointerup", "pointercancel"]) scene.addEventListener(type, () => { look = null; });

  const press = (id, fn) => $(id).addEventListener("pointerdown", e => { e.preventDefault(); fn(); });
  press("jumpBtn", () => { input.jump = true; });
  press("runBtn", () => { input.run = !input.run; $("runBtn").classList.toggle("on", input.run); });
  press("castBtn", () => game.cast());
  press("lawBtn", () => game.nextLaw());
  press("echoBtn", () => game.echo());
  press("useBtn", () => game.interact());
  press("resetBtn", () => game.resetPuzzle());
  $("menuBtn").addEventListener("click", () => game.openMenu());

  addEventListener("keydown", e => {
    const k = e.key.toLowerCase();
    keys[k] = true;
    if (!game.running) return;
    if (k === " ") input.jump = true;
    if (k === "f") game.cast();
    if (k === "q") game.nextLaw();
    if (k === "r") game.echo();
    if (k === "e") game.interact();
    if (k === "escape") game.openMenu();
  });
  addEventListener("keyup", e => { keys[e.key.toLowerCase()] = false; });
  const clear = () => { for (const k in keys) keys[k] = false; release(); look = null; };
  addEventListener("blur", clear);

  input.read = () => {
    input.x = stickX + (keys.d ? 1 : 0) - (keys.a ? 1 : 0);
    input.z = stickZ + (keys.s ? 1 : 0) - (keys.w ? 1 : 0);
    if (keys.shift) input.run = true;
    return input;
  };
  input.clear = clear;
  return input;
}
