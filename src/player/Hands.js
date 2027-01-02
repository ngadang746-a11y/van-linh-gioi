import * as THREE from "three";
import { LAWS } from "../laws/Rules.js";

// Hai cánh tay góc nhìn thứ nhất. Vẽ thành lớp riêng nên không bao giờ xuyên vào tường.
export class Hands {
  constructor() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.01, 10);
    this.scene.add(new THREE.HemisphereLight(0xdceeff, 0x536047, 2.2));
    const sun = new THREE.DirectionalLight(0xfff0d6, 1.6);
    sun.position.set(-1, 2, 1);
    this.scene.add(sun);
    const mat = color => new THREE.MeshStandardMaterial({ color, roughness: 0.85 });
    const skin = mat(0xc58f70), sleeve = mat(0x3d4a6b), cuff = mat(0xd9b45a);
    const part = (arm, geometry, material, x, y, z) => {
      const m = new THREE.Mesh(geometry, material);
      m.position.set(x, y, z);
      arm.add(m);
      return m;
    };
    // cánh tay hướng về phía trước (trục -z)
    const tube = (a, b, length) => new THREE.CylinderGeometry(a, b, length, 10).rotateX(-Math.PI / 2);
    this.arms = [-1, 1].map(side => {
      const arm = new THREE.Group();
      part(arm, tube(0.06, 0.085, 0.4), sleeve, 0, 0, 0.12);
      part(arm, tube(0.066, 0.066, 0.05), cuff, 0, 0, -0.08);
      part(arm, tube(0.045, 0.055, 0.14), skin, 0, 0, -0.16);
      part(arm, new THREE.BoxGeometry(0.11, 0.06, 0.12), skin, 0, 0, -0.27);
      for (let i = 0; i < 4; i++) part(arm, tube(0.012, 0.013, 0.08), skin, (i - 1.5) * 0.027, 0, -0.365);
      part(arm, tube(0.015, 0.018, 0.08), skin, -side * 0.07, 0, -0.27).rotation.y = side * 0.6;
      arm.userData.side = side;
      this.scene.add(arm);
      return arm;
    });
    this.orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.045, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85 }));
    this.orb.position.set(0, 0.09, -0.34);
    this.arms[1].add(this.orb);
    this.pulse = 0;
    this.time = 0;
  }
  cast() { this.pulse = 1; }
  render(renderer, view, dt, stride, walking, law) {
    this.time += dt;
    this.pulse = Math.max(0, this.pulse - dt * 2.5);
    this.camera.aspect = view.aspect;
    this.camera.updateProjectionMatrix();
    // đặt tay theo bề rộng màn hình để không che nút bấm
    const spread = Math.min(0.34, 0.2 * view.aspect);
    for (const arm of this.arms) {
      const s = arm.userData.side;
      const swing = walking ? Math.sin(stride) * s * 0.03 : Math.sin(this.time * 1.6) * 0.006;
      const push = s > 0 ? this.pulse * 0.16 : 0;
      arm.position.set(s * spread, -0.35 + swing + push * 0.4, -0.62 - push);
      arm.rotation.set(0.28, s * 0.22, 0);
    }
    this.orb.visible = !!law;
    if (law) this.orb.material.color.set(LAWS[law].color);
    this.orb.scale.setScalar(1 + this.pulse * 1.5 + Math.sin(this.time * 5) * 0.08);
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(this.scene, this.camera);
    renderer.autoClear = true;
  }
}
