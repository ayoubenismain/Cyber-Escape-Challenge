import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { boxMesh } from './Furniture.js';

/**
 * Procedural props of the 2026 era (and a few reused in 2046).
 * Everything is original geometry — no third-party models. Each builder
 * returns a Group (facing +Z unless stated) plus the handles systems need.
 */
const shadow = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };
const rbox = (w, h, d, r, mat) => shadow(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)), mat));
const canvasTex = (w, h, draw) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
};

// ------------------------------------------------------------------ desk
/** Modern desk: oak-veneer top on black steel legs. Origin on the floor, top at h. */
export function modernDesk(mats, { w = 1.8, d = 0.8, h = 0.75 } = {}) {
  const g = new THREE.Group();
  g.add(rbox(w, 0.035, d, 0.008, mats.deskTop)).position.y = h - 0.018;
  for (const sx of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.x = sx * (w / 2 - 0.08); g.add(leg);
    leg.add(boxMesh(mats.metalDark, 0.05, h - 0.035, 0.05, 0, (h - 0.035) / 2, d / 2 - 0.08));
    leg.add(boxMesh(mats.metalDark, 0.05, h - 0.035, 0.05, 0, (h - 0.035) / 2, -d / 2 + 0.08));
    leg.add(boxMesh(mats.metalDark, 0.05, 0.05, d - 0.1, 0, 0.025, 0));
    leg.add(boxMesh(mats.metalDark, 0.04, 0.04, d - 0.1, 0, h - 0.06, 0));
  }
  g.add(boxMesh(mats.metalDark, w - 0.2, 0.06, 0.02, 0, h - 0.08, -d / 2 + 0.06)); // modesty rail
  return g;
}

// ------------------------------------------------------------------ workstation
/**
 * 2026 workstation: 27" flat monitor on an arm stand, low-profile keyboard,
 * mouse, and a glass-sided tower on the floor (`towerOffset`).
 * Origin = desk top. Same handle names as the 2006 CRT workstation so the
 * ScreenTexture / ComputerMode systems work unchanged.
 */
export function modernWorkstation(mats, { towerOffset = new THREE.Vector3(0.72, -0.75, -0.05), screenW = 0.6, screenH = 0.34 } = {}) {
  const g = new THREE.Group(); g.name = 'workstation-2026';
  const monitor = new THREE.Group(); monitor.position.set(0, 0, -0.18); g.add(monitor);
  // stand
  monitor.add(rbox(0.24, 0.012, 0.18, 0.004, mats.aluminium)).position.set(0, 0.006, 0);
  monitor.add(boxMesh(mats.aluminium, 0.04, 0.3, 0.025, 0, 0.16, -0.05));
  const head = new THREE.Group(); head.position.set(0, 0.17 + screenH / 2 + 0.04, -0.02); head.rotation.x = -0.05; monitor.add(head);
  head.add(rbox(screenW + 0.02, screenH + 0.025, 0.022, 0.006, mats.plasticBlack)).position.z = -0.004;
  head.add(boxMesh(mats.plasticBlack, screenW * 0.7, screenH * 0.7, 0.03, 0, 0, -0.028));
  const screenMat = new THREE.MeshStandardMaterial({ color: 0x040506, roughness: 0.18, metalness: 0.2, emissive: 0x000000 });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(screenW, screenH), screenMat);
  screen.position.z = 0.0075; head.add(screen);
  const screenAnchor = new THREE.Object3D(); screenAnchor.position.z = 0.008; screenAnchor.userData.size = { w: screenW, h: screenH }; head.add(screenAnchor);
  const monLed = new THREE.Mesh(new THREE.SphereGeometry(0.0025, 6, 4), new THREE.MeshBasicMaterial({ color: 0x223344 }));
  monLed.position.set(screenW / 2 - 0.02, -screenH / 2 - 0.006, 0.009); head.add(monLed);
  // keyboard (low-profile, subtle warm-white backlight)
  const keyboard = new THREE.Group(); keyboard.position.set(-0.02, 0, 0.16); g.add(keyboard);
  keyboard.add(rbox(0.44, 0.018, 0.14, 0.005, mats.plasticBlack)).position.y = 0.009;
  const keys = new THREE.InstancedMesh(new RoundedBoxGeometry(0.016, 0.008, 0.016, 1, 0.002), mats.metalDark, 22 * 5);
  const m4 = new THREE.Matrix4(); let k = 0;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 22; c++) { m4.makeTranslation(-0.2 + c * 0.0187, 0.021, -0.05 + r * 0.021); keys.setMatrixAt(k++, m4); }
  keyboard.add(keys);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.11), new THREE.MeshBasicMaterial({ color: 0xc9d6e6, transparent: true, opacity: 0.05, depthWrite: false }));
  glow.rotation.x = -Math.PI / 2; glow.position.y = 0.0185; keyboard.add(glow);
  const mouse = rbox(0.06, 0.03, 0.1, 0.014, mats.plasticBlack); mouse.position.set(0.32, 0.015, 0.17); g.add(mouse);
  const pad = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.003, 0.33), mats.acoustic); pad.position.set(0.08, 0.0015, 0.15); g.add(pad);

  // tower with tempered-glass side panel (faces +Z, glass on its -X side towards the user)
  const tower = new THREE.Group(); tower.position.copy(towerOffset); g.add(tower);
  tower.add(rbox(0.22, 0.46, 0.45, 0.01, mats.plasticBlack)).position.y = 0.23;
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4), mats.glassClear); glass.position.set(-0.111, 0.24, 0); glass.rotation.y = -Math.PI / 2; tower.add(glass);
  const fanMat = new THREE.MeshBasicMaterial({ color: 0x5a6c78 });
  for (const z of [-0.1, 0.1]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.004, 6, 24), fanMat); ring.position.set(0.0, 0.32, z); ring.rotation.y = Math.PI / 2; tower.add(ring);
  }
  const ledMat = new THREE.MeshBasicMaterial({ color: 0x15201a });
  const powerButton = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.006, 16), mats.aluminium);
  powerButton.rotation.x = Math.PI / 2; powerButton.position.set(0.05, 0.43, 0.226); tower.add(powerButton);
  const led = new THREE.Mesh(new THREE.RingGeometry(0.0095, 0.012, 16), ledMat); led.position.set(0.05, 0.43, 0.2295); tower.add(led);
  const hddMat = new THREE.MeshBasicMaterial({ color: 0x101010 });
  // rear network interface: where the Ethernet cable plugs in
  const nic = boxMesh(mats.aluminium, 0.03, 0.018, 0.006, 0.06, 0.12, -0.227); tower.add(nic);
  const nicAnchor = new THREE.Object3D(); nicAnchor.position.set(0.06, 0.12, -0.235); tower.add(nicAnchor);

  return { group: g, kind: 'modern', monitor, head, screen, screenMat, screenAnchor, powerButton, led, ledMat, hddMat, monLed, tower, keyboard, mouse, nicAnchor };
}

// ------------------------------------------------------------------ network
/** Small office router with four antennas, a status LED bar and labelled ports. Faces +Z (ports on +Z). */
export function router(mats) {
  const g = new THREE.Group();
  g.add(rbox(0.3, 0.045, 0.2, 0.012, mats.plasticBlack)).position.y = 0.0225;
  for (const [x, a] of [[-0.12, -0.25], [-0.04, -0.08], [0.04, 0.08], [0.12, 0.25]]) {
    const ant = new THREE.Group(); ant.position.set(x, 0.04, -0.09); ant.rotation.z = a; g.add(ant);
    ant.add(shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.18, 8), mats.plasticBlack))).position.y = 0.09;
  }
  const ledOff = 0x1a1d1f;
  const leds = [];
  for (let i = 0; i < 5; i++) {
    const m = new THREE.MeshBasicMaterial({ color: ledOff });
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.003, 0.004), m); l.position.set(-0.05 + i * 0.025, 0.035, 0.1); g.add(l); leds.push(m);
  }
  const portMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.8 });
  const ports = [];
  for (let i = 0; i < 4; i++) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.014, 0.004), i === 0 ? new THREE.MeshStandardMaterial({ color: 0xf2c94c, roughness: 0.6 }) : portMat);
    p.position.set(-0.09 + i * 0.03, 0.02, 0.101); g.add(p); ports.push(p);
  }
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.016), new THREE.MeshBasicMaterial({ map: canvasTex(256, 34, (x) => { x.fillStyle = '#16181a'; x.fillRect(0, 0, 256, 34); x.fillStyle = '#e8e2c8'; x.font = '600 19px Inter, Arial, sans-serif'; x.fillText('LAN 1 · ARCHIVES', 6, 24); }) }));
  label.position.set(-0.04, 0.042, 0.101); label.rotation.x = -0.0; g.add(label);
  const portAnchor = new THREE.Object3D(); portAnchor.position.set(-0.09, 0.02, 0.12); g.add(portAnchor);
  let t = 0; let online = false;
  return {
    group: g, portAnchor, ports,
    setOnline(v) { online = v; leds.forEach((m, i) => m.color.setHex(v ? (i === 0 ? 0x5fe08a : 0x4fd0e0) : (i === 0 ? 0xe0a040 : ledOff))); },
    update(dt) { if (!online) return; t += dt; leds.forEach((m, i) => { if (i > 1) m.color.setHex(Math.sin(t * (7 + i * 3) + i) > 0.2 ? 0x4fd0e0 : 0x14343a); }); },
  };
}

/** RJ45 plug (clear housing + latch), oriented along +Z (contacts at +Z). */
export function rj45Plug(mats) {
  const g = new THREE.Group();
  g.add(shadow(new THREE.Mesh(new THREE.BoxGeometry(0.0118, 0.0085, 0.022), new THREE.MeshStandardMaterial({ color: 0xd8e6ee, transparent: true, opacity: 0.65, roughness: 0.2 }))));
  const contacts = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.001, 0.004), new THREE.MeshStandardMaterial({ color: 0xd8b04a, metalness: 0.9, roughness: 0.3 }));
  contacts.position.set(0, 0.004, 0.008); g.add(contacts);
  const boot = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.006, 0.018, 10), new THREE.MeshStandardMaterial({ color: 0x3a8fc0, roughness: 0.6 })));
  boot.rotation.x = Math.PI / 2; boot.position.z = -0.019; g.add(boot);
  const proxy = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.14), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  g.add(proxy); g.userData.proxy = proxy;
  return g;
}

/** Flexible-looking cable between points (rebuilt when its end moves). */
export class Cable {
  constructor(mats, { radius = 0.0035, color = 0x3a8fc0 } = {}) {
    this.mat = new THREE.MeshStandardMaterial({ color, roughness: 0.55 });
    this.radius = radius;
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), this.mat);
    this.mesh.castShadow = true;
  }

  /** points: Vector3[] control points (world/parent space) */
  set(points) {
    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
    this.mesh.geometry.dispose();
    this.mesh.geometry = new THREE.TubeGeometry(curve, Math.max(24, points.length * 10), this.radius, 6, false);
  }
}

/** Wall data/telephone socket plate. `label` printed under the port. Faces +Z. */
export function wallSocket(mats, label = 'TÉL') {
  const g = new THREE.Group();
  g.add(rbox(0.08, 0.08, 0.012, 0.004, mats.plasticWhite)).position.z = 0.006;
  const port = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.011, 0.004), new THREE.MeshStandardMaterial({ color: 0x222222 }));
  port.position.set(0, 0.008, 0.013); g.add(port);
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.012), new THREE.MeshBasicMaterial({ map: canvasTex(128, 32, (x) => { x.fillStyle = '#d9dbdc'; x.fillRect(0, 0, 128, 32); x.fillStyle = '#333'; x.font = '600 20px Inter, Arial, sans-serif'; x.textAlign = 'center'; x.fillText(label, 64, 23); }) }));
  tag.position.set(0, -0.018, 0.0125); g.add(tag);
  const proxy = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.06), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  g.add(proxy);
  return g;
}

// ------------------------------------------------------------------ terminal + locker
function drawModernTerminal(x, W, H, status, sub) {
  x.fillStyle = '#0b0e12'; x.fillRect(0, 0, W, H);
  const ok = status === 'unlocked', err = status === 'error';
  const accent = ok ? '#7fe0a0' : err ? '#f0a070' : '#8fd8e6';
  x.fillStyle = '#e9eef2'; x.font = '600 26px Inter, "Segoe UI", Arial, sans-serif'; x.fillText('Accès cartographie', 22, 44);
  x.fillStyle = '#8a96a3'; x.font = '18px Inter, "Segoe UI", Arial, sans-serif'; x.fillText('Salle II · 2026', 22, 72);
  x.strokeStyle = 'rgba(255,255,255,0.08)'; x.beginPath(); x.moveTo(22, 92); x.lineTo(W - 22, 92); x.stroke();
  x.fillStyle = accent; x.beginPath(); x.arc(32, 128, 7, 0, Math.PI * 2); x.fill();
  x.font = '600 22px Inter, "Segoe UI", Arial, sans-serif'; x.fillText(ok ? 'Autorisé' : err ? 'Commande refusée' : 'Verrouillé', 50, 136);
  x.fillStyle = '#6f7b88'; x.font = '17px Inter, "Segoe UI", Arial, sans-serif'; x.fillText(sub || (ok ? 'Casier déverrouillé' : 'Saisissez la commande'), 22, 176);
  x.fillStyle = 'rgba(143,216,230,0.12)'; x.fillRect(22, 196, W - 44, 40);
  x.fillStyle = '#8fd8e6'; x.font = '16px Inter, Arial, sans-serif'; x.fillText('Réseau des archives ' + (sub === 'offline' ? '— hors ligne' : '— connecté'), 34, 222);
}

/** Wall-mounted access-control panel (portrait touchscreen). Faces +Z. */
export function modernTerminal(mats) {
  const g = new THREE.Group();
  g.add(rbox(0.16, 0.24, 0.022, 0.012, mats.metalDark)).position.z = 0.011;
  const c = document.createElement('canvas'); c.width = 320; c.height = 256;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.104), new THREE.MeshBasicMaterial({ map: tex }));
  screen.position.set(0, 0.035, 0.0225); g.add(screen);
  const reader = new THREE.Mesh(new THREE.CircleGeometry(0.018, 24), new THREE.MeshStandardMaterial({ color: 0x15181b, roughness: 0.3 }));
  reader.position.set(0, -0.07, 0.023); g.add(reader);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x8fd8e6 });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.019, 0.021, 32), ringMat); ring.position.set(0, -0.07, 0.0232); g.add(ring);
  const setStatus = (status, sub) => {
    drawModernTerminal(ctx, 320, 256, status, sub); tex.needsUpdate = true;
    ringMat.color.setHex(status === 'unlocked' ? 0x7fe0a0 : status === 'error' ? 0xf0a070 : 0x8fd8e6);
  };
  setStatus('locked');
  return { group: g, screen, setStatus };
}

/** Steel locker (same handle names as the 2006 securityCabinet). Faces +Z. */
export function modernCabinet(mats, { w = 0.62, h = 1.05, d = 0.45 } = {}) {
  const group = new THREE.Group();
  const m = mats.metalDark, t = 0.02;
  group.add(boxMesh(m, w, t, d, 0, t / 2, 0));
  group.add(boxMesh(m, w, t, d, 0, h - t / 2, 0));
  group.add(boxMesh(m, t, h, d, -w / 2 + t / 2, h / 2, 0));
  group.add(boxMesh(m, t, h, d, w / 2 - t / 2, h / 2, 0));
  group.add(boxMesh(m, w, h, 0.012, 0, h / 2, -d / 2 + 0.006));
  group.add(boxMesh(mats.steel, w - 2 * t, 0.012, d - 0.04, 0, 0.56, -0.01));
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(w - 2 * t, h - 2 * t), new THREE.MeshStandardMaterial({ color: 0x14181c, roughness: 1 }));
  inner.position.set(0, h / 2, -d / 2 + 0.013); group.add(inner);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(w - 0.08, 0.008, 0.008), mats.ledWarm); strip.position.set(0, h - 0.04, d / 2 - 0.05); group.add(strip);
  const tray = rbox(0.2, 0.012, 0.13, 0.004, mats.acoustic); tray.position.set(0, 0.572, 0.02); group.add(tray);
  const keyAnchor = new THREE.Object3D(); keyAnchor.position.set(0, 0.582, 0.02); group.add(keyAnchor);
  const pivot = new THREE.Group(); pivot.position.set(-w / 2, 0, d / 2); group.add(pivot);
  const door = new THREE.Group(); door.position.set(w / 2, 0, 0.008); pivot.add(door);
  door.add(boxMesh(m, w - 0.004, h - 0.01, 0.016, 0, h / 2, 0));
  for (let i = 0; i < 6; i++) door.add(boxMesh(mats.black, 0.2, 0.006, 0.003, 0, h - 0.12 - i * 0.018, 0.009));
  const handle = boxMesh(mats.aluminium, 0.016, 0.16, 0.022, w / 2 - 0.06, h * 0.55, 0.018); door.add(handle);
  const boltBox = boxMesh(mats.steel, 0.04, 0.09, 0.04, w / 2 + 0.022, h * 0.55, d / 2 - 0.03); group.add(boltBox);
  const bolt = boxMesh(mats.steel, 0.05, 0.016, 0.014, w / 2 - 0.01, h * 0.55, d / 2 + 0.02); group.add(bolt);
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xff3a20 });
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.004, 0.002), ledMat); led.position.set(w / 2 + 0.022, h * 0.55 + 0.03, d / 2 - 0.009); group.add(led);
  const setUnlocked = (k) => { bolt.position.x = w / 2 - 0.01 + k * 0.045; ledMat.color.setHex(k >= 1 ? 0x40f070 : 0xff3a20); };
  return { group, pivot, door, bolt, keyAnchor, setUnlocked, size: { w, h, d } };
}

// ------------------------------------------------------------------ keys
function keyTag(text, bg, fg) {
  return new THREE.MeshStandardMaterial({ map: canvasTex(128, 64, (x) => { x.fillStyle = bg; x.fillRect(0, 0, 128, 64); x.fillStyle = fg; x.font = '700 24px Inter, Arial, sans-serif'; x.textAlign = 'center'; x.fillText(text, 64, 40); }), roughness: 0.5, side: THREE.DoubleSide });
}
function pickProxy(group) {
  const proxy = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.22), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  proxy.position.set(-0.02, 0.08, 0.01); group.add(proxy); group.userData.proxy = proxy;
}

/** Nickel security key with a laminated tag. Lies along +X. */
export function modernKey(mats, { tag = 'CARTO' } = {}) {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0xc8c4b8, metalness: 0.9, roughness: 0.28 });
  const head = shadow(new THREE.Mesh(new RoundedBoxGeometry(0.034, 0.004, 0.03, 2, 0.0018), metal)); head.position.x = -0.04; g.add(head);
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.005, 10), mats.black); hole.position.x = -0.052; g.add(hole);
  const blade = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.0035, 0.011), metal)); blade.position.x = 0.004; g.add(blade);
  for (let i = 0; i < 5; i++) { const n = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.0036, 0.004), metal); n.position.set(-0.012 + i * 0.01, 0, 0.0065 + (i % 2) * 0.002); g.add(n); }
  const tagM = new THREE.Mesh(new THREE.PlaneGeometry(0.045, 0.024), keyTag(tag, '#1e6f7a', '#eaf6f6'));
  tagM.rotation.x = -Math.PI / 2; tagM.rotation.z = 0.4; tagM.position.set(-0.09, 0.0005, 0.02); g.add(tagM);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0012, 6, 20), metal); ring.rotation.x = Math.PI / 2; ring.position.set(-0.066, 0, 0.008); g.add(ring);
  pickProxy(g);
  return g;
}

/** Speculative 2046 key: dark alloy with a light vein. Lies along +X. */
export function futureKey(mats) {
  const g = new THREE.Group();
  const alloy = new THREE.MeshStandardMaterial({ color: 0x3a3f46, metalness: 0.9, roughness: 0.25 });
  const vein = new THREE.MeshBasicMaterial({ color: 0xbfeaf2 });
  const bow = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.006, 10, 32), alloy)); bow.rotation.x = Math.PI / 2; bow.position.x = -0.05; g.add(bow);
  const core = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.0016, 6, 32), vein); core.rotation.x = Math.PI / 2; core.position.set(-0.05, 0.004, 0); g.add(core);
  const shaft = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.006, 0.01), alloy)); shaft.position.x = 0.01; g.add(shaft);
  const line = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.0012, 0.002), vein); line.position.set(0.012, 0.0036, 0); g.add(line);
  for (let i = 0; i < 3; i++) { const b = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.006, 0.012), alloy)); b.position.set(0.032 + i * 0.012, 0, 0.008 + (i % 2) * 0.004); g.add(b); }
  pickProxy(g);
  return g;
}

// ------------------------------------------------------------------ furniture & decor
/** Metal shelving unit (open, 4 levels). Faces +Z. */
export function metalShelf(mats, { w = 1.2, h = 1.9, d = 0.42, levels = 4 } = {}) {
  const g = new THREE.Group();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(boxMesh(mats.steel, 0.03, h, 0.03, sx * (w / 2 - 0.015), h / 2, sz * (d / 2 - 0.015)));
  for (let i = 0; i < levels; i++) g.add(boxMesh(mats.metalDark, w, 0.02, d, 0, 0.12 + i * ((h - 0.2) / (levels - 1)), 0));
  return g;
}

/** Black hard-shell storage case. */
export function storageCase(mats, { w = 0.42, h = 0.22, d = 0.3 } = {}) {
  const g = new THREE.Group();
  g.add(rbox(w, h, d, 0.02, mats.plasticBlack)).position.y = h / 2;
  for (const x of [-w / 3, w / 3]) g.add(boxMesh(mats.metalDark, 0.04, 0.03, 0.01, x, h * 0.75, d / 2 + 0.005));
  g.add(boxMesh(mats.metalDark, 0.12, 0.015, 0.02, 0, h + 0.008, 0));
  return g;
}

/** Thin emissive LED strip (restrained accent lighting). */
export function ledStrip(mat, len, { axis = 'x', size = 0.012 } = {}) {
  const m = new THREE.Mesh(axis === 'x' ? new THREE.BoxGeometry(len, size, size) : new THREE.BoxGeometry(size, size, len), mat);
  return m;
}

/** Wall display screen with an exhibit drawn on a canvas. Faces +Z. */
export function exhibitScreen(mats, draw, { w = 1.0, h = 0.6, px = 1024 } = {}) {
  const g = new THREE.Group();
  g.add(rbox(w + 0.03, h + 0.03, 0.03, 0.006, mats.plasticBlack)).position.z = 0.015;
  const tex = canvasTex(px, Math.round(px * h / w), draw);
  const s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, color: 0xbdbdbd }));
  s.position.z = 0.031; g.add(s);
  return g;
}

/** Modern pendant lamp: matte cone shade with a warm diffuser. */
export function modernPendant(mats, cable = 1.2) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, cable, 4), mats.black)).position.y = cable / 2;
  const shade = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.26, 0.16, 32, 1, true), new THREE.MeshStandardMaterial({ color: 0x2a2d31, metalness: 0.5, roughness: 0.45, side: THREE.DoubleSide })));
  g.add(shade);
  const diff = new THREE.Mesh(new THREE.CircleGeometry(0.24, 32), mats.ledWarm); diff.rotation.x = Math.PI / 2; diff.position.y = -0.07; g.add(diff);
  return g;
}

/** Over-ear headphones lying on the desk. */
export function headphones(mats) {
  const g = new THREE.Group();
  const band = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.009, 8, 24, Math.PI), mats.plasticBlack)); band.rotation.x = -Math.PI / 2 + 0.25; band.position.y = 0.03; g.add(band);
  for (const sx of [-1, 1]) { const cup = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.035, 20), mats.metalDark)); cup.rotation.z = Math.PI / 2; cup.position.set(sx * 0.085, 0.035, 0); cup.rotation.y = sx * 0.2; g.add(cup); }
  return g;
}

/** Steel tumbler. */
export function tumbler(mats) {
  const m = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.035, 0.19, 24), mats.steel)); m.position.y = 0.095;
  const g = new THREE.Group(); g.add(m);
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.043, 0.02, 24), mats.plasticBlack)).position.y = 0.2;
  return g;
}

/** Smartphone (2020s slab). Lies flat, screen up. */
export function smartphone(mats, { lit = false } = {}) {
  const g = new THREE.Group();
  g.add(rbox(0.075, 0.008, 0.155, 0.006, mats.aluminium)).position.y = 0.004;
  const s = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.148), lit ? new THREE.MeshBasicMaterial({ color: 0x23303c }) : mats.blackGloss);
  s.rotation.x = -Math.PI / 2; s.position.y = 0.0085; g.add(s);
  return g;
}

/** Hand-drawn sketch of a maze-like plan on paper (foreshadows the memory map). Lies flat. */
export function mapSketch(mats) {
  const tex = canvasTex(512, 360, (x, W, H) => {
    x.fillStyle = '#d8cdb0'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 1400; i++) { x.fillStyle = `rgba(90,70,40,${Math.random() * 0.05})`; x.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
    x.strokeStyle = 'rgba(40,36,30,0.75)'; x.lineWidth = 3;
    x.strokeRect(30, 30, W - 60, H - 60);
    const segs = [[30, 120, 180, 120], [180, 120, 180, 220], [120, 220, 280, 220], [260, 30, 260, 150], [330, 120, 482, 120], [380, 120, 380, 260], [100, 290, 330, 290], [430, 200, 430, 330]];
    for (const [a, b, c, d] of segs) { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }
    x.font = '26px "Caveat", cursive'; x.fillStyle = 'rgba(30,30,60,0.8)'; x.fillText('?', 70, 80); x.fillText('?', 420, 70); x.fillText('2046 →', 330, 330);
    x.globalAlpha = 0.25; x.fillStyle = '#d8cdb0'; x.fillRect(200, 40, 220, 150); x.globalAlpha = 1; // faded region
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.28), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true;
  const g = new THREE.Group(); g.add(m); return g;
}

/** Acoustic wall panel cluster (behind the desk, like a recording/lab wall). */
export function acousticPanels(mats, { cols = 3, rows = 2, size = 0.6, gap = 0.04 } = {}) {
  const g = new THREE.Group();
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) g.add(boxMesh(mats.acoustic, size, size, 0.04, (c - (cols - 1) / 2) * (size + gap), r * (size + gap), 0.02));
  return g;
}

export { canvasTex };
