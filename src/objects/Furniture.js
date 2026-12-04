import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { worldUV } from '../world/StaticBuilder.js';
import { paintingTexture, labelTexture, mulberry32 } from '../assets/textures.js';

/** Helpers ---------------------------------------------------------------- */
export function boxMesh(mat, w, h, d, x = 0, y = 0, z = 0, { uv = 1, round = 0 } = {}) {
  const g = round > 0 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(round, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d);
  worldUV(g, uv, new THREE.Vector3(x, y, z));
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

function cyl(mat, rt, rb, h, x, y, z, seg = 16) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
}

/** Bake a group's meshes (incl. instanced) into a StaticBuilder. */
export function bakeGroup(sb, group, opts) {
  group.updateMatrixWorld(true);
  group.traverse((o) => {
    if (o.isInstancedMesh) {
      const im = new THREE.Matrix4(), w = new THREE.Matrix4();
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, im); w.multiplyMatrices(o.matrixWorld, im);
        sb.add(o.geometry, o.material, { matrix: w, ...opts });
      }
    } else if (o.isMesh && !o.userData.dynamic) {
      sb.add(o.geometry, o.material, { matrix: o.matrixWorld, cast: o.castShadow, receive: o.receiveShadow, ...opts });
    }
  });
}

export function place(group, x, y, z, rotY = 0) {
  group.position.set(x, y, z); group.rotation.y = rotY; return group;
}

/** Furniture -------------------------------------------------------------- */

export function displayCabinet(mats, { w = 1.4, d = 0.7, baseH = 0.85, caseH = 0.75, items = [] } = {}) {
  const g = new THREE.Group();
  // base cabinet
  g.add(boxMesh(mats.wood, w, baseH - 0.1, d, 0, (baseH - 0.1) / 2 + 0.1, 0, { uv: 1.2, round: 0.01 }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(boxMesh(mats.wood, 0.07, 0.1, 0.07, sx * (w / 2 - 0.05), 0.05, sz * (d / 2 - 0.05)));
  g.add(boxMesh(mats.wood, w + 0.04, 0.04, d + 0.04, 0, baseH + 0.02, 0, { uv: 1.2 }));
  // carved panel lines on front
  g.add(boxMesh(mats.wood, w - 0.16, baseH - 0.36, 0.012, 0, baseH / 2 + 0.05, d / 2 + 0.006, { uv: 1.2 }));
  // glass case: frame bars + panes
  const y0 = baseH + 0.04, y1 = y0 + caseH;
  const bar = 0.025;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(boxMesh(mats.wood, bar, caseH, bar, sx * (w / 2 - bar / 2), (y0 + y1) / 2, sz * (d / 2 - bar / 2)));
  g.add(boxMesh(mats.wood, w, 0.035, d, 0, y1 + 0.017, 0, { uv: 1.2 }));
  const pane = (pw, ph, x, y, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), mats.glass);
    m.position.set(x, y, z); m.rotation.y = ry; m.renderOrder = 2; m.userData.dynamic = true;
    g.add(m); return m;
  };
  const panes = [
    pane(w, caseH, 0, (y0 + y1) / 2, d / 2, 0), pane(w, caseH, 0, (y0 + y1) / 2, -d / 2, Math.PI),
    pane(d, caseH, w / 2, (y0 + y1) / 2, 0, Math.PI / 2), pane(d, caseH, -w / 2, (y0 + y1) / 2, 0, -Math.PI / 2),
  ];
  // felt base inside
  g.add(boxMesh(mats.fabric, w - 0.06, 0.01, d - 0.06, 0, y0 + 0.005, 0));
  for (const it of items) { it.position.y += y0 + 0.01; g.add(it); }
  g.userData.panes = panes;
  return g;
}

export function desk(mats, { w = 1.5, d = 0.75, h = 0.76, drawers = true } = {}) {
  const g = new THREE.Group();
  g.add(boxMesh(mats.wood, w, 0.04, d, 0, h - 0.02, 0, { uv: 1.2, round: 0.008 }));
  // pedestal with drawers on the right, legs on the left
  const pw = 0.45;
  g.add(boxMesh(mats.wood, pw, h - 0.06, d - 0.04, w / 2 - pw / 2 - 0.02, (h - 0.06) / 2 + 0.02, 0, { uv: 1.2 }));
  for (const sx of [-1]) for (const sz of [-1, 1]) g.add(boxMesh(mats.wood, 0.06, h - 0.04, 0.06, sx * (w / 2 - 0.05), (h - 0.04) / 2, sz * (d / 2 - 0.06)));
  g.add(boxMesh(mats.wood, w - pw - 0.08, 0.08, 0.02, -pw / 2 + 0.02, h - 0.1, -d / 2 + 0.04)); // modesty rail
  g.add(boxMesh(mats.wood, w - pw - 0.08, 0.1, d - 0.1, -pw / 2 - 0.03, h - 0.1, 0)); // central drawer housing
  if (drawers) {
    for (let i = 0; i < 3; i++) {
      const y = h - 0.2 - i * 0.22;
      g.add(boxMesh(mats.wood, pw - 0.04, 0.19, 0.02, w / 2 - pw / 2 - 0.02, y, d / 2 - 0.01, { uv: 1.2 }));
      g.add(boxMesh(mats.brass, 0.08, 0.015, 0.02, w / 2 - pw / 2 - 0.02, y + 0.03, d / 2 + 0.01));
    }
  }
  return g;
}

export function officeChair(mats) {
  const g = new THREE.Group();
  g.add(boxMesh(mats.wood, 0.46, 0.05, 0.44, 0, 0.47, 0, { round: 0.015 }));
  g.add(boxMesh(mats.wood, 0.44, 0.38, 0.04, 0, 0.75, -0.2, { round: 0.012 }));
  g.add(cyl(mats.iron, 0.025, 0.025, 0.38, 0, 0.26, 0));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const leg = boxMesh(mats.iron, 0.3, 0.025, 0.04, Math.cos(a) * 0.14, 0.06, Math.sin(a) * 0.14);
    leg.rotation.y = -a; g.add(leg);
    g.add(cyl(mats.rubber, 0.025, 0.025, 0.03, Math.cos(a) * 0.28, 0.025, Math.sin(a) * 0.28, 8));
  }
  for (const sx of [-1, 1]) g.add(boxMesh(mats.wood, 0.03, 0.28, 0.03, sx * 0.2, 0.62, -0.19));
  return g;
}

export function bench(mats, { w = 1.8 } = {}) {
  const g = new THREE.Group();
  g.add(boxMesh(mats.wood, w, 0.06, 0.42, 0, 0.45, 0, { uv: 1.2, round: 0.01 }));
  g.add(boxMesh(mats.leather, w - 0.06, 0.05, 0.38, 0, 0.5, 0, { round: 0.02 }));
  for (const sx of [-1, 1]) {
    g.add(boxMesh(mats.wood, 0.06, 0.42, 0.36, sx * (w / 2 - 0.12), 0.21, 0, { uv: 1.2 }));
  }
  g.add(boxMesh(mats.wood, w - 0.3, 0.04, 0.04, 0, 0.12, 0));
  return g;
}

export function plinth(mats, { w = 0.55, h = 1.1, mat } = {}) {
  const m = mat || mats.stoneTrim;
  const g = new THREE.Group();
  g.add(boxMesh(m, w + 0.12, 0.12, w + 0.12, 0, 0.06, 0, { uv: 1 }));
  g.add(boxMesh(m, w + 0.04, 0.06, w + 0.04, 0, 0.15, 0, { uv: 1 }));
  g.add(boxMesh(m, w, h - 0.3, w, 0, 0.18 + (h - 0.3) / 2, 0, { uv: 1 }));
  g.add(boxMesh(m, w + 0.06, 0.05, w + 0.06, 0, h - 0.095, 0, { uv: 1 }));
  g.add(boxMesh(m, w + 0.12, 0.07, w + 0.12, 0, h - 0.035, 0, { uv: 1 }));
  return g;
}

export function bookshelf(mats, { w = 1.6, h = 2.1, d = 0.36, seed = 4 } = {}) {
  const g = new THREE.Group();
  const rng = mulberry32(seed);
  g.add(boxMesh(mats.wood, w, h, 0.02, 0, h / 2, -d / 2 + 0.01, { uv: 1.2 }));
  for (const sx of [-1, 1]) g.add(boxMesh(mats.wood, 0.04, h, d, sx * (w / 2 - 0.02), h / 2, 0, { uv: 1.2 }));
  const shelves = 5;
  const bookGeo = new THREE.BoxGeometry(1, 1, 1);
  const colors = [0x4a3526, 0x3b3f2c, 0x5a4a32, 0x2f2a24, 0x5d3a2a, 0x6b5d44, 0x33302a, 0x483a2a];
  const bookMats = colors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }));
  for (let s = 0; s <= shelves; s++) {
    const y = 0.06 + s * ((h - 0.12) / shelves);
    g.add(boxMesh(mats.wood, w - 0.08, 0.03, d - 0.02, 0, y, 0, { uv: 1.2 }));
    if (s === shelves) break;
    let x = -w / 2 + 0.06;
    const shelfH = (h - 0.12) / shelves - 0.05;
    while (x < w / 2 - 0.12) {
      if (rng() < 0.08) { x += 0.08 + rng() * 0.15; continue; } // gap
      const bw = 0.025 + rng() * 0.05, bh = shelfH * (0.6 + rng() * 0.35), bd = d * (0.6 + rng() * 0.3);
      const b = new THREE.Mesh(bookGeo, bookMats[Math.floor(rng() * bookMats.length)]);
      b.scale.set(bw, bh, bd);
      const lean = rng() < 0.06 ? 0.25 : 0;
      b.position.set(x + bw / 2, y + 0.015 + bh / 2, -d / 2 + 0.02 + bd / 2);
      b.rotation.z = lean;
      b.castShadow = true; b.receiveShadow = true;
      g.add(b);
      x += bw + 0.003 + lean * 0.05;
    }
  }
  return g;
}

/** Filing cabinet; returns { group, drawers[] } — drawers slide along +Z. */
export function filingCabinet(mats, { drawers = 4 } = {}) {
  const g = new THREE.Group();
  const w = 0.46, d = 0.6, h = 1.32;
  const metal = new THREE.MeshStandardMaterial({ color: 0x5e5f57, metalness: 0.6, roughness: 0.55, map: mats.iron.map, roughnessMap: mats.iron.roughnessMap });
  g.add(boxMesh(metal, w, h, d - 0.02, 0, h / 2, -0.01, { round: 0.01 }));
  const out = [];
  const dh = (h - 0.06) / drawers;
  for (let i = 0; i < drawers; i++) {
    const dg = new THREE.Group();
    const y = h - 0.03 - dh * (i + 0.5);
    dg.position.set(0, y, d / 2 - 0.01);
    dg.add(boxMesh(metal, w - 0.03, dh - 0.02, 0.02, 0, 0, 0.01, { round: 0.004 }));
    dg.add(boxMesh(mats.iron, 0.14, 0.025, 0.03, 0, dh * 0.18, 0.035));
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.04), new THREE.MeshStandardMaterial({ map: labelTexture([`${2003 + i}`], { w: 128, h: 64, font: '30px "Special Elite", monospace' }), roughness: 0.9 }));
    label.position.set(0, dh * 0.33, 0.022); dg.add(label);
    // hidden drawer body (visible when opened)
    const inner = new THREE.Group();
    inner.add(boxMesh(metal, w - 0.06, dh - 0.06, 0.01, 0, -0.01, -d + 0.08));
    for (const sx of [-1, 1]) inner.add(boxMesh(metal, 0.01, dh - 0.06, d - 0.1, sx * (w / 2 - 0.035), -0.01, -d / 2 + 0.04));
    inner.add(boxMesh(metal, w - 0.06, 0.01, d - 0.1, 0, -dh / 2 + 0.03, -d / 2 + 0.04));
    // hanging folders
    for (let k = 0; k < 6; k++) inner.add(boxMesh(new THREE.MeshStandardMaterial({ color: k % 2 ? 0x8a7a52 : 0x6f6448, roughness: 0.9 }), w - 0.08, dh - 0.09, 0.006, 0, -0.02, -0.1 - k * 0.07));
    dg.add(inner);
    dg.userData.closedZ = d / 2 - 0.01;
    g.add(dg);
    out.push(dg);
  }
  return { group: g, drawers: out };
}

export function stanchion(mats) {
  const g = new THREE.Group();
  g.add(cyl(mats.brass, 0.11, 0.13, 0.04, 0, 0.02, 0, 20));
  g.add(cyl(mats.brass, 0.018, 0.022, 0.9, 0, 0.47, 0, 10));
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), mats.brass);
  top.position.y = 0.94; top.castShadow = true; g.add(top);
  return g;
}

export function ropeBetween(mats, a, b, sag = 0.18) {
  const pts = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const p = a.clone().lerp(b, t); p.y -= sag * 4 * t * (1 - t);
    pts.push(p);
  }
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.018, 6), mats.rope);
  m.castShadow = true;
  return m;
}

export function chandelier(mats) {
  const g = new THREE.Group();
  g.add(cyl(mats.iron, 0.008, 0.008, 1.4, 0, 0.7, 0, 6));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.02, 8, 40), mats.bronze);
  ring.rotation.x = Math.PI / 2; g.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.015, 8, 30), mats.bronze);
  ring2.rotation.x = Math.PI / 2; ring2.position.y = -0.18; g.add(ring2);
  g.add(cyl(mats.bronze, 0.04, 0.06, 0.5, 0, -0.05, 0, 12));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.add(cyl(mats.bronze, 0.025, 0.02, 0.06, Math.cos(a) * 0.55, 0.04, Math.sin(a) * 0.55, 8));
    const candle = cyl(new THREE.MeshStandardMaterial({ color: 0x8f8670, roughness: 0.9 }), 0.012, 0.012, 0.06 + (i % 3) * 0.02, Math.cos(a) * 0.55, 0.1, Math.sin(a) * 0.55, 6);
    g.add(candle);
    const arm = boxMesh(mats.bronze, 0.55, 0.012, 0.012, Math.cos(a) * 0.27, 0, Math.sin(a) * 0.27);
    arm.rotation.y = -a; g.add(arm);
  }
  // cobweb strands (thin planes)
  const web = new THREE.MeshBasicMaterial({ color: 0xbfb8a8, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false });
  for (let i = 0; i < 3; i++) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.35), web);
    p.position.set(Math.cos(i * 2) * 0.35, 0.2, Math.sin(i * 2) * 0.35); p.rotation.y = i * 2; p.userData.dynamic = true;
    g.add(p);
  }
  return g;
}

export function sconce(mats) {
  const g = new THREE.Group();
  g.add(boxMesh(mats.bronze, 0.12, 0.22, 0.03, 0, 0, 0.015));
  const arm = cyl(mats.bronze, 0.012, 0.012, 0.18, 0, 0.02, 0.1, 8); arm.rotation.x = Math.PI / 2; g.add(arm);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.13, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xcbb994, emissive: 0x9a7a4a, emissiveIntensity: 0.55, side: THREE.DoubleSide, roughness: 0.9 }));
  shade.position.set(0, 0.1, 0.19); g.add(shade);
  return g;
}

export function crate(mats, s = 0.6) {
  const g = new THREE.Group();
  g.add(boxMesh(mats.woodLight, s, s * 0.8, s, 0, s * 0.4, 0, { uv: 1 }));
  for (const y of [0.06, s * 0.74]) for (const sz of [-1, 1]) g.add(boxMesh(mats.woodLight, s + 0.02, 0.06, 0.02, 0, y, sz * (s / 2 + 0.01)));
  return g;
}

export function ladder(mats, h = 3) {
  const g = new THREE.Group();
  for (const sx of [-0.22, 0.22]) g.add(boxMesh(mats.woodLight, 0.05, h, 0.06, sx, h / 2, 0));
  for (let y = 0.3; y < h; y += 0.3) g.add(boxMesh(mats.woodLight, 0.44, 0.035, 0.04, 0, y, 0));
  g.rotation.x = -0.28;
  return g;
}

export function debrisPile(mats, { n = 18, r = 0.6, seed = 3 } = {}) {
  const g = new THREE.Group();
  const rng = mulberry32(seed);
  const geo = new THREE.DodecahedronGeometry(1, 0);
  for (let i = 0; i < n; i++) {
    const s = 0.03 + rng() * 0.11;
    const m = new THREE.Mesh(geo, rng() < 0.7 ? mats.debris : mats.stone);
    const a = rng() * 6.28, d = rng() * r * (1 - s);
    m.position.set(Math.cos(a) * d, s * 0.5, Math.sin(a) * d);
    m.scale.set(s * (0.8 + rng()), s * (0.4 + rng() * 0.4), s * (0.8 + rng()));
    m.rotation.set(rng() * 3, rng() * 3, rng() * 3);
    m.castShadow = true; m.receiveShadow = true;
    g.add(m);
  }
  // flat plaster slab
  const slab = boxMesh(mats.debris, r * 0.8, 0.03, r * 0.5, 0.1, 0.02, -0.05, { uv: 1 });
  slab.rotation.set(0.08, 0.6, 0.05); g.add(slab);
  return g;
}

/** A dust sheet draped over an object (deformed plane). */
export function dustSheet(mats, { w = 0.9, h = 1.9, seed = 7 } = {}) {
  const rng = mulberry32(seed);
  const geo = new THREE.CylinderGeometry(w * 0.32, w * 0.62, h, 24, 10, true);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const a = Math.atan2(z, x);
    const fold = Math.sin(a * 9 + y * 2) * 0.03 * (0.5 - y / h) + (rng() - 0.5) * 0.008;
    const k = 1 + fold / Math.max(0.1, Math.hypot(x, z));
    pos.setXYZ(i, x * k, y, z * k);
  }
  const cap = new THREE.SphereGeometry(w * 0.33, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  cap.translate(0, h / 2 - 0.02, 0);
  geo.computeVertexNormals();
  const g = new THREE.Group();
  const m1 = new THREE.Mesh(geo, mats.fabric); m1.position.y = h / 2; m1.castShadow = true; m1.receiveShadow = true;
  const m2 = new THREE.Mesh(cap, mats.fabric); m2.position.y = h / 2; m2.castShadow = true;
  g.add(m1, m2);
  return g;
}

/** Framed painting; frame in muted bronze, canvas procedurally painted. */
export function painting(mats, { w = 1.1, h = 1.4, kind = 'landscape', seed = 1 } = {}) {
  const g = new THREE.Group();
  const tex = paintingTexture(kind, 256, Math.round(256 * h / w), seed);
  const canvasMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 });
  const c = new THREE.Mesh(new THREE.PlaneGeometry(w, h), canvasMat);
  c.position.z = 0.03; c.receiveShadow = true; g.add(c);
  const f = 0.1, d = 0.07;
  g.add(boxMesh(mats.bronze, w + f * 2, f, d, 0, h / 2 + f / 2, 0.02));
  g.add(boxMesh(mats.bronze, w + f * 2, f, d, 0, -h / 2 - f / 2, 0.02));
  g.add(boxMesh(mats.bronze, f, h, d, -w / 2 - f / 2, 0, 0.02));
  g.add(boxMesh(mats.bronze, f, h, d, w / 2 + f / 2, 0, 0.02));
  g.add(boxMesh(mats.wood, w + 0.02, h + 0.02, 0.02, 0, 0, 0.01));
  return g;
}

/** Small engraved museum plaque (text texture). */
export function plaque(mats, lines, { w = 0.6, h = 0.18, bg = '#3a3428', fg = '#c9b88e', font = '34px "Cormorant Garamond", serif' } = {}) {
  const tex = labelTexture(lines, { w: 512, h: Math.round(512 * h / w), bg, fg, font, paper: false });
  const g = new THREE.Group();
  g.add(boxMesh(mats.bronze, w + 0.03, h + 0.03, 0.015, 0, 0, 0));
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.3 }));
  p.position.z = 0.009; g.add(p);
  return g;
}

export function window2006Blind(mats, w, h) {
  // venetian blind slats — period office detail
  const g = new THREE.Group();
  const slat = new THREE.MeshStandardMaterial({ color: 0xb9b2a0, roughness: 0.7 });
  for (let y = 0; y < h * 0.55; y += 0.05) {
    const s = boxMesh(slat, 0.035, 0.004, w, 0, h - y, 0);
    s.rotation.z = 0.7; g.add(s);
  }
  return g;
}
