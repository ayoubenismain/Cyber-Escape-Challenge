import * as THREE from 'three';
import { mulberry32 } from '../assets/textures.js';

/** Classical bust (composed primitives, marble). Origin at base. */
export function bust(mats, { mat } = {}) {
  const m = mat || mats.marble;
  const g = new THREE.Group();
  const add = (geo, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz); mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh); return mesh;
  };
  // socle
  add(new THREE.CylinderGeometry(0.09, 0.12, 0.08, 20), 0, 0.04, 0);
  add(new THREE.CylinderGeometry(0.06, 0.08, 0.06, 16), 0, 0.11, 0);
  // chest & shoulders
  const chest = new THREE.SphereGeometry(1, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55);
  add(chest, 0, 0.14, 0, 0.21, 0.22, 0.12);
  add(new THREE.SphereGeometry(1, 16, 12), -0.15, 0.3, 0, 0.08, 0.06, 0.08);
  add(new THREE.SphereGeometry(1, 16, 12), 0.15, 0.3, 0, 0.08, 0.06, 0.08);
  // drapery fold across chest
  add(new THREE.TorusGeometry(0.14, 0.018, 8, 24, Math.PI), 0, 0.26, 0.05, 1, 0.8, 1, 0.3, 0, Math.PI * 1.1);
  // neck & head
  add(new THREE.CylinderGeometry(0.045, 0.055, 0.12, 14), 0, 0.39, 0.0);
  add(new THREE.SphereGeometry(1, 24, 18), 0, 0.5, 0.01, 0.085, 0.11, 0.1);
  add(new THREE.SphereGeometry(1, 16, 12), 0, 0.53, -0.015, 0.092, 0.1, 0.095); // hair mass
  add(new THREE.BoxGeometry(0.018, 0.04, 0.03), 0, 0.49, 0.105, 1, 1, 1, -0.2); // nose
  add(new THREE.SphereGeometry(1, 10, 8), 0, 0.43, 0.075, 0.035, 0.03, 0.03); // chin
  // curls
  const rng = mulberry32(5);
  for (let i = 0; i < 14; i++) {
    const a = rng() * Math.PI * 1.6 - 0.3, e = 0.3 + rng() * 0.9;
    add(new THREE.SphereGeometry(0.022, 8, 6), Math.cos(a) * 0.08 * Math.cos(e - 0.6), 0.52 + Math.sin(e) * 0.07, Math.sin(a) * 0.08 * 0.9 - 0.01);
  }
  return g;
}

/** Robed standing figure on its own socle. Height ≈ 1.75 m. */
export function robedStatue(mats, { mat, seed = 2 } = {}) {
  const m = mat || mats.marble;
  const g = new THREE.Group();
  const rng = mulberry32(seed);
  const prof = [];
  const H = 1.25;
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const r = 0.27 - t * 0.12 + Math.sin(t * Math.PI) * 0.03 - (t > 0.85 ? (t - 0.85) * 0.5 : 0);
    prof.push(new THREE.Vector2(Math.max(0.05, r), t * H));
  }
  const robe = new THREE.LatheGeometry(prof, 40);
  const pos = robe.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const a = Math.atan2(z, x);
    const fold = Math.sin(a * 11 + Math.sin(y * 3) * 0.8) * 0.018 * (1 - y / H) + Math.sin(a * 5 + y * 2) * 0.01;
    const r = Math.hypot(x, z) || 1;
    pos.setXYZ(i, x * (1 + fold / r), y, z * (1 + fold / r) * 0.78);
  }
  robe.computeVertexNormals();
  const add = (geo, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz); mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh); return mesh;
  };
  add(new THREE.CylinderGeometry(0.33, 0.35, 0.1, 24), 0, 0.05, 0);
  add(robe, 0, 0.1, 0);
  add(new THREE.SphereGeometry(1, 20, 14), 0, 1.38, 0, 0.19, 0.12, 0.12); // shoulders
  add(new THREE.CylinderGeometry(0.04, 0.05, 0.1, 12), 0, 1.5, 0);
  add(new THREE.SphereGeometry(1, 20, 16), 0, 1.6, 0.01, 0.075, 0.098, 0.09);
  add(new THREE.SphereGeometry(1, 14, 10), 0, 1.63, -0.012, 0.082, 0.085, 0.085);
  // arms: one down, one bent holding a scroll
  add(new THREE.CapsuleGeometry(0.04, 0.42, 4, 10), -0.2, 1.12, 0.02, 1, 1, 1, 0, 0, 0.08);
  add(new THREE.CapsuleGeometry(0.04, 0.26, 4, 10), 0.2, 1.24, 0.02, 1, 1, 1, 0, 0, -0.1);
  add(new THREE.CapsuleGeometry(0.036, 0.24, 4, 10), 0.13, 1.08, 0.12, 1, 1, 1, 1.25, 0.4, 0);
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.26, 12), 0.05, 1.04, 0.2, 1, 1, 1, 0, 0, 1.4);
  // drape over shoulder
  add(new THREE.TorusGeometry(0.16, 0.035, 8, 20, Math.PI * 1.2), 0.02, 1.2, 0.04, 1, 1.3, 0.7, 0.2, 0, 2.2 + rng() * 0.1);
  return g;
}

/** Armillary sphere — historical scientific instrument (bronze). */
export function armillary(mats) {
  const g = new THREE.Group();
  const m = mats.bronze;
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.09, 0.32, 16), m);
  stand.position.y = 0.16; g.add(stand);
  const pivot = new THREE.Group(); pivot.position.y = 0.52; pivot.rotation.z = 0.4; g.add(pivot);
  const radii = [0.2, 0.2, 0.2, 0.17];
  radii.forEach((r, i) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.008, 6, 48), m);
    ring.rotation.set(i === 0 ? Math.PI / 2 : 0, i * 0.8, i === 3 ? 0.41 : 0);
    ring.castShadow = true;
    pivot.add(ring);
  });
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), mats.brass); pivot.add(core);
  const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.5, 6), m); pivot.add(axis);
  g.userData.spin = pivot;
  return g;
}

/** Amphora/vase from a lathe profile. */
export function vase(mats, { h = 0.5, mat, seed = 1 } = {}) {
  const pts = [];
  const rng = mulberry32(seed);
  const belly = 0.16 + rng() * 0.06;
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const r = 0.06 + Math.sin(t * Math.PI) * belly * (t < 0.75 ? 1 : 0.6) + (t > 0.9 ? 0.03 : 0);
    pts.push(new THREE.Vector2(r * h * 2, t * h));
  }
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), mat || new THREE.MeshStandardMaterial({ color: 0x6d5236, roughness: 0.8 }));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
