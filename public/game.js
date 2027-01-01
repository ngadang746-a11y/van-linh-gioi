
async function startGame() {
  const container = document.getElementById("scene");
  const loading = document.getElementById("loading");
  const statusText = document.getElementById("status");
  const joystick = document.getElementById("joystick");
  const stick = document.getElementById("stick");
  const jumpButton = document.getElementById("jump");
  const interactButton = document.getElementById("interact");

  try {
    const THREE = await import(
      "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js"
    );

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x9bc9e8);
    scene.fog = new THREE.Fog(0x9bc9e8, 35, 110);

    const camera = new THREE.PerspectiveCamera(
      65,
      container.clientWidth / container.clientHeight,
      0.1,
      200
    );

    const renderer = new THREE.WebGLRenderer({
      antialias: true
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Ánh sáng
    const sunlight = new THREE.DirectionalLight(0xffffff, 2);
    sunlight.position.set(20, 35, 15);
    sunlight.castShadow = true;
    scene.add(sunlight);

    scene.add(new THREE.HemisphereLight(0xc9e8ff, 0x52633b, 1.5));

    // Mặt đất
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(200, 200),
      new THREE.MeshStandardMaterial({ color: 0x477b3d })
    );

    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Đường đất
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 200),
      new THREE.MeshStandardMaterial({ color: 0x9b815d })
    );

    road.rotation.x = -Math.PI / 2;
    road.position.y = 0.02;
    scene.add(road);

    // Tạo cây
    function createTree(x, z) {
      const tree = new THREE.Group();

      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.28, 2, 7),
        new THREE.MeshStandardMaterial({ color: 0x68452b })
      );

      trunk.position.y = 1;
      tree.add(trunk);

      const leaves = new THREE.Mesh(
        new THREE.ConeGeometry(1.2, 3, 7),
        new THREE.MeshStandardMaterial({ color: 0x216b35 })
      );

      leaves.position.y = 3;
      tree.add(leaves);

      tree.position.set(x, 0, z);
      tree.traverse(object => {
        if (object.isMesh) object.castShadow = true;
      });

      scene.add(tree);
    }

    // Tạo rừng
    for (let i = 0; i < 100; i++) {
      const x = (Math.random() - 0.5) * 90;
      const z = (Math.random() - 0.5) * 100;

      if (Math.abs(x) > 7) createTree(x, z);
    }

    // Tạo đá
    for (let i = 0; i < 35; i++) {
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(
          0.4 + Math.random() * 0.8
        ),
        new THREE.MeshStandardMaterial({ color: 0x777b80 })
      );

      rock.position.set(
        (Math.random() - 0.5) * 80,
        0.45,
        (Math.random() - 0.5) * 90
      );

      rock.castShadow = true;
      scene.add(rock);
    }

    // Nhân vật
    const player = new THREE.Group();

    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.45, 0.9, 4, 8),
      new THREE.MeshStandardMaterial({ color: 0x2858a0 })
    );

    body.position.y = 1.05;
    player.add(body);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0xf0c39a })
    );

    head.position.y = 1.95;
    player.add(head);

    player.position.set(0, 0, 5);
    scene.add(player);

    // Camera
    camera.position.set(0, 5, 10);
    camera.lookAt(player.position);

    // Điều khiển
    const keys = {};
    let moveX = 0;
    let moveZ = 0;
    let velocityY = 0;
    let onGround = true;
    let facing = 0;

    window.addEventListener("keydown", event => {
      keys[event.key.toLowerCase()] = true;
    });

    window.addEventListener("keyup", event => {
      keys[event.key.toLowerCase()] = false;
    });

    // Cần điều khiển cảm ứng
    let joystickActive = false;

    joystick.addEventListener("pointerdown", event => {
      joystickActive = true;
      joystick.setPointerCapture(event.pointerId);
      updateJoystick(event);
    });

    joystick.addEventListener("pointermove", event => {
      if (joystickActive) updateJoystick(event);
    });

    function updateJoystick(event) {
      const rect = joystick.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      let dx = event.clientX - centerX;
      let dy = event.clientY - centerY;

      const max = rect.width * 0.32;
      const distance = Math.hypot(dx, dy);

      if (distance > max) {
        dx = dx / distance * max;
        dy = dy / distance * max;
      }

      moveX = dx / max;
      moveZ = dy / max;

      stick.style.transform =
        `translate(${dx}px, ${dy}px)`;
    }

    function stopJoystick() {
      joystickActive = false;
      moveX = 0;
      moveZ = 0;
      stick.style.transform = "translate(0px, 0px)";
    }

    joystick.addEventListener("pointerup", stopJoystick);
    joystick.addEventListener("pointercancel", stopJoystick);

    // Nhảy
    jumpButton.addEventListener("click", () => {
      if (onGround) {
        velocityY = 8;
        onGround = false;
      }
    });

    // Tương tác
    interactButton.addEventListener("click", () => {
      statusText.textContent =
        "Bạn đang khám phá vùng đất linh thú";
    });

    // Vòng lặp game
    const clock = new THREE.Clock();

    function animate() {
      requestAnimationFrame(animate);

      const delta = Math.min(clock.getDelta(), 0.05);

      let x = moveX;
      let z = moveZ;

      if (keys["w"] || keys["arrowup"]) z -= 1;
      if (keys["s"] || keys["arrowdown"]) z += 1;
      if (keys["a"] || keys["arrowleft"]) x -= 1;
      if (keys["d"] || keys["arrowright"]) x += 1;

      const length = Math.hypot(x, z);

      if (length > 0) {
        x /= length;
        z /= length;

        player.position.x += x * 7 * delta;
        player.position.z += z * 7 * delta;

        facing = Math.atan2(x, z);
        player.rotation.y = facing;
      }

      // Giới hạn khu vực di chuyển
      player.position.x = THREE.MathUtils.clamp(
        player.position.x, -95, 95
      );

      player.position.z = THREE.MathUtils.clamp(
        player.position.z, -95, 95
      );

      // Trọng lực và nhảy
      if (!onGround) {
        velocityY -= 20 * delta;
        player.position.y += velocityY * delta;

        if (player.position.y <= 0) {
          player.position.y = 0;
          velocityY = 0;
          onGround = true;
        }
      }

      // Camera theo nhân vật
      const cameraTarget = new THREE.Vector3(
        player.position.x,
        player.position.y + 4,
        player.position.z + 8
      );

      camera.position.lerp(cameraTarget, 0.08);

      camera.lookAt(
        player.position.x,
        player.position.y + 1,
        player.position.z
      );

      renderer.render(scene, camera);
    }

    loading.style.display = "none";
    animate();

    // Thay đổi kích thước màn hình
    window.addEventListener("resize", () => {
      camera.aspect =
        container.clientWidth / container.clientHeight;

      camera.updateProjectionMatrix();

      renderer.setSize(
        container.clientWidth,
        container.clientHeight
      );
    });

  } catch (error) {
    console.error(error);
    loading.textContent =
      "Không thể tải thế giới 3D. Hãy kiểm tra kết nối Internet.";
  }
}

startGame();
