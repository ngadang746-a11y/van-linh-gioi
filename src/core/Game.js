import * as THREE from "three";
import { LAWS } from "../laws/Rules.js";
import { LawManager } from "../laws/LawManager.js";
import { PUZZLES, ZONES, LENGTH } from "../missions/Puzzles.js";
import { WorldManager, checkpoint, firstOfZone, countOfZone, startZ } from "../world/WorldManager.js";
import { EchoSystem } from "../memory/EchoSystem.js";
import { Player } from "../player/Player.js";
import { Hands } from "../player/Hands.js";
import { HUD } from "../ui/HUD.js";
import { Menu } from "../ui/Menu.js";
import { createControls } from "./Controls.js";
import { Sound } from "./Audio.js";
import { applyUI, setupLayoutEditor } from "../ui/Settings.js";
import { load, save } from "./SaveSystem.js";
import { overlap } from "./Physics.js";

export class Game {
  constructor(container) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
        this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    container.appendChild(this.renderer.domElement);
    this.camera = new THREE.PerspectiveCamera(75, 1, 0.1, 200);
    this.camera.rotation.order = "YXZ";
    const resize = () => {
      this.renderer.setSize(innerWidth, innerHeight, false);
      this.camera.aspect = innerWidth / innerHeight;
      this.camera.fov = innerWidth > innerHeight ? 62 : 75;
      this.camera.updateProjectionMatrix();
    };
    addEventListener("resize", resize);
    resize();
    this.data = load();
    this.setQuality();
    this.running = false;
    this.audio = new Sound(() => this.data);
    this.player = new Player();
    this.hud = new HUD(this);
    this.menu = new Menu(this);
    this.input = createControls(this);
    this.hands = new Hands();
    this.editing = false;
    setupLayoutEditor(this);
    applyUI(this.data);
    document.getElementById("gearBtn").addEventListener("click", () => this.openSettings());
    this.build();
    this.menu.splash();
  }

  // Mượt: máy yếu. Cân bằng. Nét cao: nét tối đa.
  setQuality() {
    const q = this.data.quality;
    this.renderer.setPixelRatio(q === "low" ? 1 : Math.min(devicePixelRatio, q === "mid" ? 1.25 : 2));
    this.renderer.setSize(innerWidth, innerHeight, false);
    if (!this.sun) return;
    this.sun.castShadow = q !== "low";
    this.sun.shadow.mapSize.setScalar(q === "high" ? 2048 : 1024);
    this.sun.shadow.map?.dispose();
    this.sun.shadow.map = null;
  }

  build() {
    this.scene = new THREE.Scene();
    this.scene.add(new THREE.HemisphereLight(0xdceeff, 0x6a6458, 1.4));
    const sun = this.sun = new THREE.DirectionalLight(0xfff0d6, 2.2);
    sun.castShadow = true;
        Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 60 });
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
    this.scene.add(sun, sun.target);
    this.setQuality();
    this.world = new WorldManager(this.scene);
    this.echoes = new EchoSystem(this.scene);
    this.laws = new LawManager(this);
    this.law = this.data.laws[0] ?? null;
    this.spent = 0;
    // khôi phục những câu đố đã giải
    for (const i of this.data.solved) this.open(i);
    for (const s of this.world.shards) s.mesh.visible = !this.data.laws.includes(s.law);
    this.travel(this.data.zone);
  }
  restart(data) { this.data = data; this.save(); this.build(); applyUI(this.data); this.audio.refresh(); }
  save() { save(this.data); }
  toast(text, time) { this.hud.toast(text, time); }

  open(i) {
    for (const t of this.world.segments[i]) {
      if (["gate", "barrier", "veil"].includes(t.kind)) t.gone = true;
      if (t.kind === "relic" && this.data.relics.includes(t.home.x + ":" + t.home.z)) t.gone = true;
      // cầu được giữ cố định để đi lại về sau
      if (["lift", "mover", "water"].includes(t.kind)) {
        if (t.hoverAt !== undefined) t.pos.y = t.home.y + t.hoverAt;
        else if (t.kind === "lift") t.pos.y = t.home.y + t.lift;
        else if (t.kind === "water") { t.frozenWater = true; t.pos.y = -1; t.mesh.material.color.set(0xcdefff); }
        t.fixedOpen = true;
        t.pos.x = t.home.x;
        t.kind = "done";
        t.material = null;
        t.solid = true;
      }
      t.sync();
    }
  }

  unlocked(zone) { return zone === 0 || this.data.solved.includes(firstOfZone(zone) - 1); }
  current() {
    const zone = Math.max(0, Math.min(ZONES.length - 1, Math.round(this.player.pos.x / 100)));
    const k = Math.max(0, Math.min(countOfZone(zone) - 1, Math.floor(-this.player.pos.z / LENGTH)));
    return firstOfZone(zone) + k;
  }
  // chọn một màn bất kỳ đã mở khóa; màn đã giải được dựng lại để chơi lại
  playLevel(i) {
    this.travel(PUZZLES[i].zone);
    if (this.data.solved.includes(i)) this.replay = i;
    this.respawn(i);
    this.resetPuzzle();
    this.play();
  }
  levelOpen(i) { return i === 0 || this.data.solved.includes(i) || this.data.solved.includes(i - 1); }
  travel(zone) {
    this.replay = null;
    if (!this.unlocked(zone)) zone = 0;
    this.data.zone = zone;
    let i = firstOfZone(zone);
    while (i < firstOfZone(zone) + countOfZone(zone) - 1 && this.data.solved.includes(i)) i++;
    this.respawn(i);
    this.scene.background = new THREE.Color(ZONES[zone].sky);
    this.scene.fog = new THREE.Fog(ZONES[zone].sky, 25, 70);
    this.echoes.clear();
    this.save();
  }
  respawn(i = this.current()) {
    this.player.teleport(checkpoint(i));
    this.spent = 0;
    this.casts = 0;
  }
  resetPuzzle() {
    const i = this.current();
    this.echoes.clear();
    // phòng đã giải cũng dựng lại được để chơi lại và thử tổ hợp
    if (this.data.solved.includes(i)) this.replay = i;
    for (const t of this.world.segments[i]) { t.mesh.material.color.set(t.tint ?? t.color); t.reset(); }
    this.respawn(i);
    this.toast("Đã đặt lại câu đố.");
  }

  play() {
    this.menu.hide();
    document.getElementById("hud").hidden = false;
    this.running = true;
    this.menu.fromGame = false;
    this.audio.refresh();
    this.toast(PUZZLES[this.current()].hint, 7);
  }
  openSettings() {
    this.openMenu();
    this.menu.fromGame = true;
    this.menu.go("settings");
  }
  startLayout() {
    this.editing = true;
    this.menu.hide();
    document.getElementById("hud").hidden = false;
    document.getElementById("hud").classList.add("editing");
    document.getElementById("editBar").hidden = false;
  }
  endLayout() {
    this.editing = false;
    document.getElementById("hud").classList.remove("editing");
    document.getElementById("editBar").hidden = true;
    document.getElementById("hud").hidden = true;
    this.menu.go("settings");
  }
  openMenu() {
    this.running = false;
    this.input.clear();
    this.save();
    document.getElementById("hud").hidden = true;
    this.menu.main();
  }

  // Vật đang được ngắm: gần tâm màn hình nhất và không bị tường che.
  target() {
    const eye = this.player.pos.clone(); eye.y += 1.5;
    const ray = new THREE.Raycaster(eye, this.player.direction(), 0, 20);
    this.scene.updateMatrixWorld();
    const meshes = this.world.all().filter(t => t.mesh.visible || t.material === "hidden" && !t.gone).map(t => t.mesh);
    const hit = ray.intersectObjects(meshes, false).find(h => {
      const t = h.object.userData.thing;
      return !t.ghost || t.state;
    });
    const t = hit?.object.userData.thing;
    return t && t.material ? t : null;
  }
  nextLaw() {
    const owned = this.data.laws;
    if (!owned.length) return this.toast("Bạn chưa nhặt được mảnh quy luật nào.");
    this.law = owned[(owned.indexOf(this.law) + 1) % owned.length];
    this.toast(`${LAWS[this.law].name}: ${LAWS[this.law].info}`);
  }
  cast() {
    if (!this.law) return this.toast("Bạn chưa có quy luật.");
    const law = LAWS[this.law], t = this.target();
    if (!t) return this.toast("Hãy đưa tâm ngắm vào một vật.");
    if (this.player.energy < law.cost) return this.toast("Chưa đủ năng lượng, đợi một chút.");
    const dir = this.player.direction().setY(0).normalize();
    if (!this.laws.apply(t, this.law, dir)) return this.toast("Vật liệu này không phản ứng với " + law.name + ".");
    this.player.energy -= law.cost;
    this.casts++;
    this.hands.cast();
    this.audio.play(200 + Object.keys(LAWS).indexOf(this.law) * 120);
    t.sync();
  }
  discover(combo) {
    if (!this.data.combos[combo.id]) {
      this.data.combos[combo.id] = { who: this.data.name, zone: ZONES[this.data.zone].name, at: new Date().toLocaleString("vi-VN") };
      this.save();
    }
    this.toast(`✨ Tổ hợp ${combo.name}: ${combo.info}`, 6);
  }
  revealed(t) {
    if (t.kind === "relic") {
      const id = t.home.x + ":" + t.home.z;
      if (!this.data.relics.includes(id)) this.data.relics.push(id);
      t.gone = true; this.save();
      this.toast(`Tìm thấy di vật! (${this.data.relics.length}/3)`);
    } else this.toast("Một cấu trúc ẩn hiện ra.");
  }
  echo() { this.toast(this.echoes.toggle(this.player)); }
  pickUp(s) {
    s.mesh.visible = false;
    this.data.laws.push(s.law);
    this.law = s.law;
    this.save();
    this.hands.grab();
    this.audio.play(660, 0.6);
    this.toast(`Nhận mảnh quy luật ${LAWS[s.law].name}! ${LAWS[s.law].info}`, 7);
  }
  // mảnh quy luật đang ở trong tầm tay thì với lấy, không thì xem gợi ý
  interact() {
    const p = this.player.pos;
    const near = this.world.shards.find(s => s.mesh.visible && Math.hypot(p.x - s.mesh.position.x, p.z - s.mesh.position.z) < 3);
    if (near) return this.pickUp(near);
    this.toast(PUZZLES[this.current()].hint, 8);
  }

  step(dt, input) {
    const p = this.player;
    this.spent += dt;
    p.energy = Math.min(100, p.energy + 14 * dt);
    p.update(dt, input, this.world);
    const note = this.echoes.update(dt, p);
    if (note) this.toast(note);
    // tấm đè: người, bản sao hoặc thùng gỗ
    const weights = [p.pos, ...this.echoes.echoes.map(e => e.pos), ...this.world.segments.flat().filter(t => t.kind === "crate").map(t => t.pos)];
    for (const t of this.world.segments.flat()) if (t.kind === "plate") {
      t.pressed = (t.material !== "hidden" || t.revealed) && weights.some(w => Math.abs(w.x - t.pos.x) < 0.95 && Math.abs(w.z - t.pos.z) < 0.95 && w.y < 0.4);
      t.mesh.material.emissiveIntensity = t.pressed ? 1.4 : 0.35;
    }
    this.laws.update(dt);

    for (const s of this.world.shards) {
      s.mesh.rotation.y += dt * 2;
      if (s.mesh.visible && Math.hypot(p.pos.x - s.mesh.position.x, p.pos.z - s.mesh.position.z) < 1.2) {
        this.pickUp(s);
      }
    }
    if (p.pos.y < -2.5) { this.respawn(); this.toast("Bạn rơi vào hư không và quay lại điểm đầu phòng."); }

    // đã vượt qua ranh giới cuối phòng = giải xong
    const zone = this.data.zone, first = firstOfZone(zone);
    for (let i = first; i < first + countOfZone(zone); i++) {
      const again = this.replay === i;
      if ((again || !this.data.solved.includes(i)) && p.pos.z < startZ(i) - LENGTH + 0.3 && p.pos.y > -0.5 && p.onGround) {
        const time = Math.round(this.spent * 10) / 10;
        const stars = 1 + (time <= PUZZLES[i].par) + (this.casts <= PUZZLES[i].casts);
        if (!again) this.data.solved.push(i);
        this.replay = null;
        this.data.records[i] = Math.min(time, this.data.records[i] ?? Infinity);
        this.data.stars[i] = Math.max(stars, this.data.stars[i] ?? 0);
        this.spent = 0;
        this.casts = 0;
        this.echoes.clear();
        this.open(i);
        this.save();
        this.audio.play(440, 0.5);
        this.toast(`✓ ${PUZZLES[i].name} ${"★".repeat(stars)}${"☆".repeat(3 - stars)} (${time}s)`, 5);
      }
    }
    // màn có giới hạn thời gian
    const now = this.current(), limit = PUZZLES[now].limit;
    if (limit && this.spent > limit && (this.replay === now || !this.data.solved.includes(now))) {
      this.resetPuzzle();
      this.toast("⏱ Hết giờ! Thử lại nhé.");
    }
    for (const portal of this.world.portals) {
      portal.mesh.rotation.y += dt;
      if (portal.zone === zone && Math.hypot(p.pos.x - portal.x, p.pos.z - portal.z) < 1.2) {
        if (zone + 1 < ZONES.length && this.unlocked(zone + 1)) {
          this.travel(zone + 1);
          this.toast("Bạn bước vào " + ZONES[zone + 1].name, 6);
        } else if (zone === ZONES.length - 1) {
          this.respawn(first);
          this.openMenu();
          this.menu.show(`<h2>Bạn đã vượt cả 5 cấp độ</h2><p>Thực tại đã thay đổi theo tay bạn.</p>${this.menu.button("Về màn hình chính", "main")}`);
        }
      }
    }
    this.hud.update(dt);
  }

  frame(dt) {
    // đang cầm dọc trên điện thoại thì tạm dừng
    const portrait = matchMedia("(orientation:portrait) and (pointer:coarse)").matches;
    if (this.running && !this.manual && !portrait) this.step(dt, this.input.read());
    const p = this.player;
    this.camera.position.set(p.pos.x, p.pos.y + 1.5, p.pos.z);
    this.camera.rotation.set(p.pitch, p.yaw, 0);
    // nhịp bước chân: tính theo quãng đường thật sự đi được
    const moved = this.last ? Math.hypot(p.pos.x - this.last.x, p.pos.z - this.last.z) : 0;
    this.last = { x: p.pos.x, z: p.pos.z };
    const walking = this.running && p.onGround && moved > 0.01 && moved < 1;
    if (walking) this.stride = (this.stride ?? 0) + moved * 1.9;
    if (walking) this.camera.position.y += Math.abs(Math.sin(this.stride)) * 0.035;
    this.sun.position.set(p.pos.x - 7, 20, p.pos.z + 6);
    this.sun.target.position.set(p.pos.x, 0, p.pos.z - 4);
    this.renderer.render(this.scene, this.camera);
    this.hands.visible = this.running;
    if (this.running) this.hands.update(dt, { stride: this.stride ?? 0, walking, running: this.input.run, vy: p.onGround ? 0 : p.vy, yaw: p.yaw, pushing: p.pushing, law: this.law });
  }
}
