import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { labelTexture, mulberry32 } from '../assets/textures.js';
import { boxMesh } from './Furniture.js';

const shadow = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };

/** A sheet of paper lying flat (or pinned when `upright`). Text preview is drawn on it. */
export function paperSheet(mats, { w = 0.21, h = 0.297, lines = [], handwritten = false, tint = '#cdbf9e', upright = false, curl = 0.01, seed = 1 } = {}) {
  const tex = labelTexture(lines.length ? lines : ['', '— — — — — —', '— — — — —', '— — — — — — —', '— — — —'], {
    w: 256, h: Math.round(256 * h / w), bg: tint,
    font: handwritten ? '22px "Caveat", cursive' : '15px "Special Elite", monospace',
    align: 'left', fg: handwritten ? '#2a2a4a' : '#2b241b',
  });
  const geo = new THREE.PlaneGeometry(w, h, 6, 8);
  const rng = mulberry32(seed);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / w, y = p.getY(i) / h;
    p.setZ(i, curl * (x * x * 2 + y * y) + (rng() - 0.5) * 0.0015);
  }
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, side: THREE.DoubleSide });
  const m = new THREE.Mesh(geo, mat);
  if (!upright) m.rotation.x = -Math.PI / 2;
  m.receiveShadow = true; m.castShadow = true;
  const g = new THREE.Group(); g.add(m);
  m.position.y = upright ? 0 : 0.002;
  return g;
}

export function paperStack(mats, { n = 8, seed = 2 } = {}) {
  const g = new THREE.Group();
  const rng = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    const s = boxMesh(mats.paper, 0.21, 0.003, 0.297, (rng() - 0.5) * 0.02, 0.0015 + i * 0.003, (rng() - 0.5) * 0.02);
    s.rotation.y = (rng() - 0.5) * 0.15; g.add(s);
  }
  return g;
}

export function book(mats, { w = 0.16, h = 0.235, t = 0.035, color = 0x4a3526, open = false } = {}) {
  const g = new THREE.Group();
  const cover = new THREE.MeshStandardMaterial({ color, roughness: 0.75 });
  if (!open) {
    g.add(shadow(new THREE.Mesh(new RoundedBoxGeometry(w, t, h, 2, 0.004), cover)));
    const pages = shadow(new THREE.Mesh(new THREE.BoxGeometry(w - 0.01, t - 0.008, h - 0.008), mats.paper));
    pages.position.x = 0.006; g.add(pages);
    g.children.forEach((c) => (c.position.y += t / 2));
  } else {
    for (const s of [-1, 1]) {
      const c = shadow(new THREE.Mesh(new THREE.BoxGeometry(w, 0.006, h), cover)); c.position.set(s * w / 2, 0.003, 0); c.rotation.z = -s * 0.06; g.add(c);
      const pg = shadow(new THREE.Mesh(new THREE.BoxGeometry(w - 0.012, 0.012, h - 0.012), mats.paper)); pg.position.set(s * (w / 2 - 0.004), 0.011, 0); pg.rotation.z = -s * 0.06; g.add(pg);
    }
  }
  return g;
}

/** Banker's desk lamp; returns { group, light } (light anchored at shade). */
export function deskLamp(mats) {
  const g = new THREE.Group();
  g.add(shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.02, 24), mats.brass))).position.y = 0.01;
  const stem = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 8), mats.brass)); stem.position.y = 0.17; g.add(stem);
  const shade = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.09, 0.08, 24, 1, true, 0, Math.PI), mats.lampShade));
  shade.rotation.set(0, Math.PI / 2, Math.PI / 2); shade.position.set(0, 0.33, 0.05);
  shade.material.side = THREE.DoubleSide; g.add(shade);
  const shade2 = shade.clone(); shade2.rotation.set(0, -Math.PI / 2, Math.PI / 2); g.add(shade2);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), mats.bulb); bulb.position.set(0, 0.315, 0.05); g.add(bulb);
  const light = new THREE.PointLight(0xffc98a, 2.2, 4.5, 1.6);
  light.position.set(0, 0.28, 0.08);
  g.add(light);
  return { group: g, light, bulb };
}

export function mug(mats) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: 0x5a6160, roughness: 0.5 });
  const body = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.095, 20, 1, true), m)); body.position.y = 0.048; body.material.side = THREE.DoubleSide; g.add(body);
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.036, 20), m); bottom.rotation.x = -Math.PI / 2; bottom.position.y = 0.002; g.add(bottom);
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.038, 20), new THREE.MeshStandardMaterial({ color: 0x1a120c, roughness: 0.3 })); coffee.rotation.x = -Math.PI / 2; coffee.position.y = 0.03; g.add(coffee);
  const handle = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.007, 8, 16, Math.PI), m)); handle.position.set(0.04, 0.05, 0); handle.rotation.z = -Math.PI / 2; g.add(handle);
  return g;
}

export function stickyNote(lines = [], color = '#c9b867') {
  const tex = labelTexture(lines, { w: 128, h: 128, bg: color, font: '20px "Caveat", cursive', fg: '#262640', align: 'left', paper: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.075), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide }));
  m.castShadow = false;
  return m;
}

export function crumpledPaper(mats, seed = 3) {
  const geo = new THREE.IcosahedronGeometry(0.04, 1);
  const rng = mulberry32(seed);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = 0.7 + rng() * 0.5;
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.85, p.getZ(i) * k);
  }
  geo.computeVertexNormals();
  return shadow(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xd8ccae, roughness: 1, flatShading: true })));
}

export function trashBin(mats) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: 0x3d3f3a, metalness: 0.5, roughness: 0.6, side: THREE.DoubleSide, wireframe: false });
  const b = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.32, 24, 1, true), m)); b.position.y = 0.16; g.add(b);
  const rim = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.006, 6, 24), m)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.32; g.add(rim);
  const base = new THREE.Mesh(new THREE.CircleGeometry(0.12, 24), m); base.rotation.x = -Math.PI / 2; base.position.y = 0.005; g.add(base);
  return g;
}

export function corkboard(mats, { w = 0.9, h = 0.6 } = {}) {
  const g = new THREE.Group();
  const cork = new THREE.MeshStandardMaterial({ color: 0x8a6a46, roughness: 1, map: mats.carpet.map });
  g.add(boxMesh(mats.wood, w + 0.05, h + 0.05, 0.02, 0, 0, 0));
  const c = shadow(new THREE.Mesh(new THREE.PlaneGeometry(w, h), cork)); c.position.z = 0.011; g.add(c);
  return g;
}

export function pin(color = 0x8a2a20) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 6), new THREE.MeshStandardMaterial({ color, roughness: 0.4 }));
  return m;
}

/** Wall calendar / poster with text. */
export function wallSheet(mats, lines, { w = 0.3, h = 0.42, font, bg = '#c8bb98' } = {}) {
  const tex = labelTexture(lines, { w: 256, h: Math.round(256 * h / w), bg, font: font || '18px "Special Elite", monospace', align: 'left' });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide }));
  m.receiveShadow = true;
  return m;
}

export function floppyDisk(color = 0x2b2d30) {
  const g = new THREE.Group();
  g.add(shadow(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.0035, 0.094), new THREE.MeshStandardMaterial({ color, roughness: 0.5 }))));
  const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.004, 0.03), new THREE.MeshStandardMaterial({ color: 0x9a9a98, metalness: 0.8, roughness: 0.35 }));
  shutter.position.set(0.005, 0.0005, -0.032); g.add(shutter);
  const label = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.004, 0.04), new THREE.MeshStandardMaterial({ color: 0xd8d0b8, roughness: 0.9 }));
  label.position.set(0, 0.0004, 0.02); g.add(label);
  return g;
}

export function cdSpindle() {
  const g = new THREE.Group();
  const discs = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 32), new THREE.MeshStandardMaterial({ color: 0xa8a8b0, metalness: 0.9, roughness: 0.2 })));
  discs.position.y = 0.025; g.add(discs);
  const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.11, 32, 1, true), new THREE.MeshStandardMaterial({ color: 0xcfd6d8, transparent: true, opacity: 0.25, roughness: 0.1, depthWrite: false }));
  dome.position.y = 0.06; g.add(dome);
  g.add(shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.01, 32), new THREE.MeshStandardMaterial({ color: 0x222222 }))));
  return g;
}

export function flipPhone() {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: 0x6b6f74, metalness: 0.7, roughness: 0.35 });
  const a = shadow(new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.012, 0.09, 2, 0.005), m)); a.position.y = 0.006; g.add(a);
  const b = shadow(new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.01, 0.09, 2, 0.005), m));
  b.position.set(0, 0.03, -0.085); b.rotation.x = -1.2; g.add(b);
  return g;
}

export function mp3Player() {
  const g = new THREE.Group();
  g.add(shadow(new THREE.Mesh(new RoundedBoxGeometry(0.04, 0.01, 0.075, 2, 0.006), new THREE.MeshStandardMaterial({ color: 0xd8d8d4, roughness: 0.25 }))));
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.011, 20), new THREE.MeshStandardMaterial({ color: 0xbdbdb8, roughness: 0.5 }));
  wheel.position.z = 0.016; g.add(wheel);
  const scr = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.011, 0.022), new THREE.MeshStandardMaterial({ color: 0x1d2224, roughness: 0.2 }));
  scr.position.z = -0.018; g.add(scr);
  return g;
}

export function usbKey() {
  const g = new THREE.Group();
  g.add(shadow(new THREE.Mesh(new RoundedBoxGeometry(0.018, 0.008, 0.055, 2, 0.003), new THREE.MeshStandardMaterial({ color: 0x2c3540, roughness: 0.4 }))));
  const plug = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.0045, 0.012), new THREE.MeshStandardMaterial({ color: 0xaaaaaa, metalness: 0.9, roughness: 0.3 }));
  plug.position.z = -0.033; g.add(plug);
  return g;
}

export function rotaryPhone(mats) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: 0x1c1a18, roughness: 0.35 });
  const body = shadow(new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), m)); body.scale.set(0.1, 0.07, 0.11); g.add(body);
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.006, 24), mats.brass); dial.position.set(0, 0.05, 0.06); dial.rotation.x = 0.9; g.add(dial);
  const hand = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.14, 4, 10), m)); hand.rotation.z = Math.PI / 2; hand.position.y = 0.085; g.add(hand);
  return g;
}

export function typewriter(mats) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: 0x23251f, roughness: 0.4, metalness: 0.3 });
  g.add(shadow(new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.1, 0.26, 2, 0.02), m))).position.y = 0.05;
  const roller = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.38, 16), mats.rubber)); roller.rotation.z = Math.PI / 2; roller.position.set(0, 0.12, -0.08); g.add(roller);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++) {
    const k = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 10), mats.brass);
    k.position.set(-0.11 + c * 0.024 + r * 0.006, 0.08 + r * 0.012, 0.1 - r * 0.022); g.add(k);
  }
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.14), mats.paper); sheet.position.set(0, 0.19, -0.1); sheet.rotation.x = -0.25; g.add(sheet);
  return g;
}
