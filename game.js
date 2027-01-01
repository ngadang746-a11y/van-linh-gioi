
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

const container = document.getElementById("scene");
const statusText = document.getElementById("status");

if (!container) {
  throw new Error("Không tìm thấy phần tử scene trong index.html");
}

// ===============================
// 1. KHỞI TẠO THẾ GIỚI
// ===============================

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bbbd1);
scene.fog = new THREE.Fog(0x9bbbd1, 25, 100);

const camera = new THREE.PerspectiveCamera(
  75,
  container.clientWidth / container.clientHeight,
  0.1,
  300
);

camera.position.set(0, 1.7, 5);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance"
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

container.innerHTML = "";
container.appendChild(renderer.domElement);

// ===============================
// 2. ÁNH SÁNG
// ===============================

scene.add(new THREE.HemisphereLight(0xdceeff, 0x536047, 2));

const sunlight = new THREE.DirectionalLight(0xfff0d6, 2.5);
sunlight.position.set(-15, 25, 10);
sunlight.castShadow = true;
sunlight.shadow.mapSize.set(1024, 1024);
scene.add(sunlight);

// ===============================
// 3. MẶT ĐẤT
// ===============================

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(200, 200),
  new THREE.MeshStandardMaterial({
    color: 0x55734b,
    roughness: 1
  })
);

ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// ===============================
// 4. TẠO CẢNH QUAN
// ===============================

const treeMaterial = new THREE.MeshStandardMaterial({
  color: 0x315b35,
  roughness: 1
});

const trunkMaterial = new THREE.MeshStandardMaterial({
  color: 0x60402b
});

function createTree(x, z, scale = 1) {
  const tree = new THREE.Group();

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.25, 2.5, 6),
    trunkMaterial
  );

  trunk.position.y = 1.25;
  tree.add(trunk);

  const leaves = new THREE.Mesh(
    new THREE.ConeGeometry(1.3, 3, 7),
    treeMaterial
  );

  leaves.position.y = 3;
  tree.add(leaves);

  tree.position.set(x, 0, z);
  tree.scale.setScalar(scale);
  tree.traverse(object => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });

  scene.add(tree);
}

for (let i = 0; i < 65; i++) {
  const angle = Math.random() * Math.PI * 2;
  const distance = 12 + Math.random() * 65;

  createTree(
    Math.cos(angle) * distance,
    Math.sin(angle) * distance,
    0.7 + Math.random() * 0.7
  );
}

// ===============================
// 5. NHÂN VẬT GÓC NHÌN THỨ NHẤT
// ===============================

const player = {
  position: new THREE.Vector3(0, 0, 5),
  velocityY: 0,
  speed: 5,
  running: false,
  grounded: true
};

const playerGroup = new THREE.Group();
scene.add(playerGroup);

// ===============================
// 6. TẠO CÁNH TAY VÀ BÀN TAY
// ===============================

const skinMaterial = new THREE.MeshStandardMaterial({
  color: 0xc58f70,
  roughness: 0.85
});

const sleeveMaterial = new THREE.MeshStandardMaterial({
  color: 0x514b3d,
  roughness: 0.9
});

function createArm(side) {
  const arm = new THREE.Group();

  const sleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.13, 0.48, 10),
    sleeveMaterial
  );

  sleeve.rotation.x = -0.5;
  sleeve.position.set(0, -0.2, 0);
  arm.add(sleeve);

  const forearm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.105, 0.4, 10),
    skinMaterial
  );

  forearm.rotation.x = -0.5;
  forearm.position.set(0, -0.48, -0.04);
  arm.add(forearm);

  const hand = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.18, 0.12),
    skinMaterial
  );

  hand.position.set(0, -0.72, -0.07);
  arm.add(hand);

  for (let i = 0; i < 4; i++) {
    const finger = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.02, 0.11, 6),
      skinMaterial
    );

    finger.position.set(
      (i - 1.5) * 0.035,
      -0.82,
      -0.07
    );

    arm.add(finger);
  }

  const thumb = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.025, 0.1, 6),
    skinMaterial
  );

  thumb.position.set(side * 0.1, -0.73, -0.1);
  thumb.rotation.z = side * -0.6;
  arm.add(thumb);

  arm.position.set(side * 0.38, -0.35, -0.65);

  arm.traverse(object => {
    if (object.isMesh) {
      object.castShadow = true;
    }
  });

  camera.add(arm);
  return arm;
}

const leftArm = createArm(-1);
const rightArm = createArm(1);

scene.add(camera);

// ===============================
// 7. ĐIỀU KHIỂN NGƯỜI CHƠI
// ===============================

const keys = {};
const joystick = {
  x: 0,
  y: 0
};

window.addEventListener("keydown", event => {
  keys[event.code] = true;
});

window.addEventListener("keyup", event => {
  keys[event.code] = false;
});

// ===============================
// 8. NÚT CẢM ỨNG
// ===============================

const controls = document.createElement("div");

controls.style.cssText = `
position:absolute;
bottom:20px;
left:0;
right:0;
display:flex;
justify-content:space-between;
padding:15px;
pointer-events:none;
z-index:10;
`;

const movePad = document.createElement("div");

movePad.style.cssText = `
width:110px;
height:110px;
border-radius:50%;
background:rgba(255,255,255,0.15);
border:2px solid rgba(255,255,255,0.5);
pointer-events:auto;
touch-action:none;
`;

const moveDot = document.createElement("div");

moveDot.style.cssText = `
width:42px;
height:42px;
border-radius:50%;
background:rgba(255,255,255,0.65);
position:relative;
left:32px;
top:32px;
`;

movePad.appendChild(moveDot);

const actionArea = document.createElement("div");

actionArea.style.cssText = `
display:flex;
align-items:flex-end;
gap:12px;
pointer-events:auto;
`;

function makeButton(label) {
  const button = document.createElement("button");
  button.textContent = label;

  button.style.cssText = `
  width:58px;
  height:58px;
  border-radius:50%;
  border:2px solid white;
  background:rgba(30,30,30,0.55);
  color:white;
  font-size:14px;
  font-weight:bold;
  touch-action:none;
  `;

  return button;
}

const jumpButton = makeButton("NHẢY");
const runButton = makeButton("CHẠY");

actionArea.append(runButton, jumpButton);
controls.append(movePad, actionArea);
container.appendChild(controls);

let activeTouch = null;

movePad.addEventListener("pointerdown", event => {
  activeTouch = event.pointerId;
  movePad.setPointerCapture(activeTouch);
  updateJoystick(event);
});

movePad.addEventListener("pointermove", event => {
  if (event.pointerId === activeTouch) {
    updateJoystick(event);
  }
});

function updateJoystick(event) {
  const rect = movePad.getBoundingClientRect();

  const dx = event.clientX - (rect.left + rect.width / 2);
  const dy = event.clientY - (rect.top + rect.height / 2);

  const max = 38;
  const length = Math.hypot(dx, dy);
  const scale = length > max ? max / length : 1;

  joystick.x = dx * scale / max;
  joystick.y = dy * scale / max;

  moveDot.style.transform =
    `translate(${joystick.x * max}px, ${joystick.y * max}px)`;
}

function resetJoystick() {
  activeTouch = null;
  joystick.x = 0;
  joystick.y = 0;
  moveDot.style.transform = "translate(0,0)";
}

movePad.addEventListener("pointerup", resetJoystick);
movePad.addEventListener("pointercancel", resetJoystick);

runButton.addEventListener("pointerdown", () => {
  player.running = true;
});

runButton.addEventListener("pointerup", () => {
  player.running = false;
});

runButton.addEventListener("pointercancel", () => {
  player.running = false;
});

jumpButton.addEventListener("pointerdown", () => {
  if (player.grounded) {
    player.velocityY = 6;
    player.grounded = false;
  }
});

// ===============================
// 9. XOAY CAMERA
// ===============================

let yaw = 0;
let pitch = 0;
let lookTouch = null;
let lastX = 0;
let lastY = 0;

renderer.domElement.style.touchAction = "none";

renderer.domElement.addEventListener("pointerdown", event => {
  if (event.pointerType === "touch") {
    lookTouch = event.pointerId;
    lastX = event.clientX;
    lastY = event.clientY;
    renderer.domElement.setPointerCapture(lookTouch);
  }
});

renderer.domElement.addEventListener("pointermove", event => {
  if (event.pointerId !== lookTouch) return;

  yaw -= (event.clientX - lastX) * 0.004;
  pitch -= (event.clientY - lastY) * 0.004;

  pitch = THREE.MathUtils.clamp(
    pitch,
    -1.3,
    1.3
  );

  lastX = event.clientX;
  lastY = event.clientY;
});

function stopLook(event) {
  if (event.pointerId === lookTouch) {
    lookTouch = null;
  }
}

renderer.domElement.addEventListener("pointerup", stopLook);
renderer.domElement.addEventListener("pointercancel", stopLook);

// ===============================
// 10. HOẠT ẢNH NHÂN VẬT
// ===============================

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);
  const time = clock.elapsedTime;

  const forward =
    (keys["KeyW"] || keys["ArrowUp"] ? 1 : 0) -
    (keys["KeyS"] || keys["ArrowDown"] ? 1 : 0) -
    joystick.y;

  const strafe =
    (keys["KeyD"] || keys["ArrowRight"] ? 1 : 0) -
    (keys["KeyA"] || keys["ArrowLeft"] ? 1 : 0) +
    joystick.x;

  const moving = Math.abs(forward) + Math.abs(strafe) > 0.1;

  const speed = player.running ? 8 : player.speed;

  const direction = new THREE.Vector3(
    strafe,
    0,
    -forward
  );

  if (direction.lengthSq() > 1) direction.normalize();

  direction.applyAxisAngle(
    new THREE.Vector3(0, 1, 0),
    yaw
  );

  player.position.addScaledVector(
    direction,
    speed * delta
  );

  // Trọng lực và nhảy
  player.velocityY -= 15 * delta;
  player.position.y += player.velocityY * delta;

  if (player.position.y < 0) {
    player.position.y = 0;
    player.velocityY = 0;
    player.grounded = true;
  }

  // Camera
  camera.position.set(
    player.position.x,
    1.7 + player.position.y,
    player.position.z
  );

  camera.rotation.order = "YXZ";
  camera.rotation.y = yaw;
  camera.rotation.x = pitch;

  // Chuyển động tay
  const walkAmount = moving ? 1 : 0;
  const intensity = player.running ? 1.6 : 1;

  leftArm.position.y =
    -0.35 + Math.sin(time * 8) * 0.025 * walkAmount;

  rightArm.position.y =
    -0.35 - Math.sin(time * 8) * 0.025 * walkAmount;

  leftArm.rotation.x =
    Math.sin(time * 8) * 0.08 * walkAmount * intensity;

  rightArm.rotation.x =
    -Math.sin(time * 8) * 0.08 * walkAmount * intensity;

  // Rung camera nhẹ khi di chuyển
  if (moving && player.grounded) {
    camera.position.y +=
      Math.abs(Math.sin(time * 8)) * 0.025;
  }

  renderer.render(scene, camera);

  if (statusText) {
    statusText.textContent = "VẠN GIỚI | Đang hoạt động";
  }
}

// ===============================
// 11. THAY ĐỔI KÍCH THƯỚC
// ===============================

window.addEventListener("resize", () => {
  const width = container.clientWidth;
  const height = container.clientHeight;

  if (!width || !height) return;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderer.setSize(width, height);
});

animate();
