
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

const container = document.getElementById("scene");
const loading = document.getElementById("loading");
const statusText = document.getElementById("status");

try {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x91b8c4);
  scene.fog = new THREE.Fog(0x91b8c4, 35, 110);

  const camera = new THREE.PerspectiveCamera(
    65, window.innerWidth / window.innerHeight, 0.1, 200
  );

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  container.appendChild(renderer.domElement);

  const sunlight = new THREE.DirectionalLight(0xffedca, 2.2);
  sunlight.position.set(15, 25, 10);
  sunlight.castShadow = true;
  scene.add(sunlight);
  scene.add(new THREE.HemisphereLight(0xc9eaff, 0x42613b, 1.5));

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 180),
    new THREE.MeshStandardMaterial({ color: 0x507c42 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const path = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 180),
    new THREE.MeshStandardMaterial({ color: 0xb49a6b })
  );
  path.rotation.x = -Math.PI / 2;
  path.position.y = 0.025;
  scene.add(path);

  function createTree(x, z, scale = 1) {
    const tree = new THREE.Group();

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.4, 3, 7),
      new THREE.MeshStandardMaterial({ color: 0x65452d })
    );
    trunk.position.y = 1.5;
    trunk.castShadow = true;
    tree.add(trunk);

    const leaves = new THREE.Mesh(
      new THREE.ConeGeometry(1.8, 4, 7),
      new THREE.MeshStandardMaterial({ color: 0x245c35 })
    );
    leaves.position.y = 4;
    leaves.castShadow = true;
    tree.add(leaves);

    tree.position.set(x, 0, z);
    tree.scale.setScalar(scale);
    scene.add(tree);
  }

  for (let i = 0; i < 100; i++) {
    const x = (Math.random() - 0.5) * 130;
    const z = (Math.random() - 0.5) * 150;
    if (Math.abs(x) < 7) continue;
    createTree(x, z, 0.7 + Math.random() * 0.8);
  }

  for (let i = 0; i < 35; i++) {
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.5 + Math.random() * 1.2),
      new THREE.MeshStandardMaterial({ color: 0x777d77 })
    );
    rock.position.set(
      (Math.random() - 0.5) * 100,
      0.5,
      (Math.random() - 0.5) * 100
    );
    scene.add(rock);
  }

  const player = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.45, 1, 4, 8),
    new THREE.MeshStandardMaterial({ color: 0x263f6b })
  );
  body.position.y = 1;
  player.add(body);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.38, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xf0c5a0 })
  );
  head.position.y = 1.95;
  player.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.39, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0x171820 })
  );
  hair.position.y = 2.15;
  hair.scale.set(1, 0.65, 1);
  player.add(hair);

  player.position.set(0, 0, 5);
  scene.add(player);

  camera.position.set(0, 5, 11);
  camera.lookAt(player.position);

  const keys = {};
  let joyX = 0;
  let joyY = 0;
  let jumping = false;
  let jumpSpeed = 0;

  window.addEventListener("keydown", e => {
    keys[e.key.toLowerCase()] = true;
  });

  window.addEventListener("keyup", e => {
    keys[e.key.toLowerCase()] = false;
  });

  const joystick = document.getElementById("joystick");
  const stick = document.getElementById("stick");
  let dragging = false;

  function moveJoystick(event) {
    const rect = joystick.getBoundingClientRect();
    let dx = event.clientX - (rect.left + rect.width / 2);
    let dy = event.clientY - (rect.top + rect.height / 2);
    const max = 32;
    const distance = Math.hypot(dx, dy);

    if (distance > max) {
      dx = dx / distance * max;
      dy = dy / distance * max;
    }

    joyX = dx / max;
    joyY = dy / max;
    stick.style.transform = `translate(${dx}px, ${dy}px)`;
  }

  joystick.addEventListener("pointerdown", event => {
    dragging = true;
    joystick.setPointerCapture(event.pointerId);
    moveJoystick(event);
  });

  joystick.addEventListener("pointermove", event => {
    if (dragging) moveJoystick(event);
  });

  function releaseJoystick() {
    dragging = false;
    joyX = 0;
    joyY = 0;
    stick.style.transform = "translate(0, 0)";
  }

  joystick.addEventListener("pointerup", releaseJoystick);
  joystick.addEventListener("pointercancel", releaseJoystick);

  document.getElementById("jump").addEventListener("click", () => {
    if (!jumping) {
      jumping = true;
      jumpSpeed = 0.16;
    }
  });

  document.getElementById("interact").addEventListener("click", () => {
    statusText.textContent = "Đang quan sát xung quanh";
    setTimeout(() => {
      statusText.textContent = "Đang khám phá";
    }, 1800);
  });

  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    const delta = Math.min(clock.getDelta(), 0.05);

    let forward = 0;
    let sideways = 0;

    if (keys.w || keys.arrowup) forward++;
    if (keys.s || keys.arrowdown) forward--;
    if (keys.a || keys.arrowleft) sideways--;
    if (keys.d || keys.arrowright) sideways++;

    forward -= joyY;
    sideways += joyX;

    const length = Math.hypot(forward, sideways);
    if (length > 1) {
      forward /= length;
      sideways /= length;
    }

    const speed = 7 * delta;
    player.position.z -= forward * speed;
    player.position.x += sideways * speed;

    player.position.x = THREE.MathUtils.clamp(player.position.x, -75, 75);
    player.position.z = THREE.MathUtils.clamp(player.position.z, -75, 75);

    if (length > 0.1) {
      player.rotation.y = Math.atan2(sideways, forward);
    }

    if (jumping) {
      player.position.y += jumpSpeed;
      jumpSpeed -= 0.009;
      if (player.position.y <= 0) {
        player.position.y = 0;
        jumping = false;
        jumpSpeed = 0;
      }
    }

    camera.position.lerp(
      new THREE.Vector3(
        player.position.x,
        player.position.y + 5,
        player.position.z + 9
      ),
      0.08
    );

    camera.lookAt(
      player.position.x,
      player.position.y + 1,
      player.position.z
    );

    renderer.render(scene, camera);
  }

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  loading.style.display = "none";
  animate();

} catch (error) {
  console.error(error);
  loading.textContent = "Không thể tải thế giới 3D. Hãy kiểm tra kết nối Internet.";
}
