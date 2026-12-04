import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/** Beige CRT workstation (c. 2001–2006). All parts face +Z. Origin = desk top. */
export function createWorkstation(mats) {
  const g = new THREE.Group();
  g.name = 'workstation';
  const beige = mats.plastic;
  const add = (mesh, parent = g) => { mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh; };
  const rbox = (w, h, d, r, mat = beige) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat);

  // ---------------- CRT monitor ----------------
  const monitor = new THREE.Group();
  monitor.position.set(-0.12, 0, -0.08);
  g.add(monitor);
  // swivel base
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.02, 32), beige), monitor).position.y = 0.01;
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.05, 24), beige), monitor).position.y = 0.04;
  const head = new THREE.Group(); head.position.y = 0.07; monitor.add(head);
  const W = 0.4, H = 0.37, FD = 0.06;
  // front bezel
  const bezel = add(rbox(W, H, FD, 0.02), head); bezel.position.set(0, H / 2, 0.15);
  // tapered back housing (frustum built from a scaled box)
  const back = new THREE.BoxGeometry(W * 0.92, H * 0.88, 0.34, 1, 1, 1);
  const p = back.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getZ(i) < 0) { p.setX(i, p.getX(i) * 0.55); p.setY(i, p.getY(i) * 0.62 - 0.02); }
  back.computeVertexNormals();
  const backMesh = add(new THREE.Mesh(back, beige), head); backMesh.position.set(0, H / 2 - 0.005, -0.04);
  // vents on back top
  for (let i = 0; i < 7; i++) add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.004, 0.012), mats.black), head).position.set(0, H * 0.78, -0.02 - i * 0.025);
  // screen recess
  const recess = add(new THREE.Mesh(new THREE.BoxGeometry(0.325, 0.255, 0.01), mats.black), head);
  recess.position.set(0, H / 2 + 0.018, 0.18 + 0.001);
  // glass screen (slightly bulged)
  const SW = 0.3, SH = 0.225;
  const sg = new THREE.PlaneGeometry(SW, SH, 16, 12);
  const sp = sg.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i) / (SW / 2), y = sp.getY(i) / (SH / 2);
    sp.setZ(i, 0.012 * (1 - 0.5 * (x * x + y * y)));
  }
  sg.computeVertexNormals();
  const screenMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.18, metalness: 0.2 });
  const screen = new THREE.Mesh(sg, screenMat);
  screen.position.set(0, H / 2 + 0.018, 0.186);
  head.add(screen);
  // brand strip + power button + LED on bezel
  const brand = add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.008, 0.002), mats.plasticDark), head); brand.position.set(0, 0.03, 0.181);
  const monBtn = add(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.006, 12), mats.plasticDark), head);
  monBtn.rotation.x = Math.PI / 2; monBtn.position.set(0.16, 0.028, 0.181);
  const monLed = new THREE.Mesh(new THREE.SphereGeometry(0.003, 8, 6), new THREE.MeshBasicMaterial({ color: 0x3a2a10 }));
  monLed.position.set(0.14, 0.028, 0.182); head.add(monLed);
  // anchor used to align the camera & HTML overlay with the glass
  const screenAnchor = new THREE.Object3D();
  screenAnchor.position.copy(screen.position).add(new THREE.Vector3(0, 0, 0.012));
  head.add(screenAnchor);
  screenAnchor.userData.size = { w: SW, h: SH };

  // ---------------- tower ----------------
  const tower = new THREE.Group();
  tower.position.set(0.5, 0, -0.12);
  g.add(tower);
  const TW = 0.19, TH = 0.42, TD = 0.44;
  add(rbox(TW, TH, TD, 0.01), tower).position.y = TH / 2;
  const front = add(rbox(TW + 0.006, TH - 0.01, 0.02, 0.006), tower); front.position.set(0, TH / 2, TD / 2);
  for (let i = 0; i < 2; i++) {
    const bay = add(rbox(0.16, 0.042, 0.01, 0.003), tower); bay.position.set(0, TH - 0.05 - i * 0.05, TD / 2 + 0.012);
    const tray = add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.003, 0.004), mats.plasticDark), tower); tray.position.set(0, TH - 0.055 - i * 0.05, TD / 2 + 0.018);
  }
  const floppy = add(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.006, 0.006), mats.black), tower); floppy.position.set(0, TH - 0.15, TD / 2 + 0.012);
  const floppyBtn = add(new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.006, 0.006), mats.plasticDark), tower); floppyBtn.position.set(0.06, TH - 0.162, TD / 2 + 0.012);
  // power button (interactive)
  const powerButton = add(new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.012, 20), mats.plasticDark), tower);
  powerButton.rotation.x = Math.PI / 2; powerButton.position.set(0, TH - 0.21, TD / 2 + 0.014);
  powerButton.name = 'power-button';
  const ring = add(new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.003, 6, 20), beige), tower); ring.position.set(0, TH - 0.21, TD / 2 + 0.013);
  const reset = add(new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.008, 10), mats.plasticDark), tower);
  reset.rotation.x = Math.PI / 2; reset.position.set(0.045, TH - 0.21, TD / 2 + 0.012);
  const ledMat = new THREE.MeshBasicMaterial({ color: 0x1a2a14 });
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.004, 8, 6), ledMat); led.position.set(-0.04, TH - 0.235, TD / 2 + 0.013); tower.add(led);
  const hddMat = new THREE.MeshBasicMaterial({ color: 0x2a1a0a });
  const hdd = new THREE.Mesh(new THREE.SphereGeometry(0.004, 8, 6), hddMat); hdd.position.set(-0.04, TH - 0.25, TD / 2 + 0.013); tower.add(hdd);
  for (let i = 0; i < 10; i++) add(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.004, 0.004), mats.plasticDark), tower).position.set(0, 0.04 + i * 0.012, TD / 2 + 0.012);
  // case badge sticker
  const badge = add(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.002), new THREE.MeshStandardMaterial({ color: 0x5a6070, metalness: 0.5, roughness: 0.4 })), tower);
  badge.position.set(0.05, 0.12, TD / 2 + 0.012);

  // ---------------- keyboard ----------------
  const keyboard = new THREE.Group();
  keyboard.position.set(-0.1, 0, 0.2);
  keyboard.rotation.x = 0.05;
  g.add(keyboard);
  const kb = add(rbox(0.46, 0.028, 0.17, 0.008), keyboard); kb.position.y = 0.014;
  const keyGeo = new RoundedBoxGeometry(0.017, 0.01, 0.017, 1, 0.002);
  const keyMat = new THREE.MeshStandardMaterial({ map: beige.map, color: 0xd6cdb4, roughness: 0.6 });
  const keys = [];
  const rows = [14, 14, 13, 12, 3];
  rows.forEach((n, r) => {
    for (let c = 0; c < n; c++) keys.push([-0.2 + c * 0.0195 + r * 0.004, 0.06 - r * 0.0205, 1]);
  });
  // numpad
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) keys.push([0.135 + c * 0.0195, 0.06 - r * 0.0205, 1]);
  const keyInst = new THREE.InstancedMesh(keyGeo, keyMat, keys.length + 1);
  const m4 = new THREE.Matrix4();
  keys.forEach(([x, z], i) => { m4.makeTranslation(x, 0.031, -z); keyInst.setMatrixAt(i, m4); });
  m4.compose(new THREE.Vector3(-0.08, 0.031, 0.082 - 0.06 + 0.02), new THREE.Quaternion(), new THREE.Vector3(6, 1, 1));
  keyInst.setMatrixAt(keys.length, m4); // space bar
  keyInst.castShadow = true;
  keyboard.add(keyInst);

  // ---------------- mouse + pad ----------------
  const pad = add(new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.004, 0.18, 2, 0.002), new THREE.MeshStandardMaterial({ color: 0x2f3438, roughness: 0.95 })));
  pad.position.set(0.33, 0.002, 0.22);
  const mouse = add(new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), beige));
  mouse.scale.set(0.031, 0.018, 0.055); mouse.position.set(0.33, 0.016, 0.22);
  const mouseBtnLine = add(new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.001, 0.03), mats.plasticDark)); mouseBtnLine.position.set(0.33, 0.034, 0.2);
  // cables (mouse, keyboard, monitor → tower)
  const tube = (pts, r = 0.004, mat = mats.cableBeige) => add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), 40, r, 6), mat));
  tube([[0.33, 0.012, 0.165], [0.34, 0.006, 0.08], [0.42, 0.006, -0.05], [0.5, 0.05, -0.36], [0.48, 0.15, -0.36]]);
  tube([[-0.1, 0.012, 0.11], [-0.05, 0.006, 0.0], [0.2, 0.006, -0.25], [0.45, 0.08, -0.36], [0.47, 0.18, -0.36]]);
  tube([[-0.12, 0.2, -0.33], [-0.05, 0.1, -0.42], [0.2, 0.005, -0.4], [0.45, 0.25, -0.36]], 0.006, mats.cable);
  tube([[0.5, 0.2, -0.36], [0.62, 0.05, -0.38], [0.66, -0.4, -0.35], [0.7, -0.74, -0.3]], 0.006, mats.cable); // to wall socket

  // ---------------- speakers ----------------
  for (const sx of [-0.42, 0.24]) {
    const sgp = new THREE.Group(); sgp.position.set(sx, 0, -0.05); g.add(sgp);
    add(rbox(0.08, 0.16, 0.09, 0.008), sgp).position.y = 0.08;
    const cone = add(new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.004, 20), mats.plasticDark), sgp);
    cone.rotation.x = Math.PI / 2; cone.position.set(0, 0.07, 0.046);
    const tw = add(new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.004, 14), mats.plasticDark), sgp);
    tw.rotation.x = Math.PI / 2; tw.position.set(0, 0.125, 0.046);
  }

  return { group: g, monitor, head, screen, screenMat, screenAnchor, powerButton, led, ledMat, hddMat, monLed, tower, keyboard, mouse };
}
