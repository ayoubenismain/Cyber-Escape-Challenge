import * as THREE from 'three';
import { mulberry32, fbm } from '../assets/textures.js';
import { boxMesh } from './Furniture.js';

function canvas(w, h = w) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return { c, ctx: c.getContext('2d') };
}
function tex(c, color = true) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Draws the museum's hourglass emblem (original design). */
export function drawHourglass(ctx, cx, cy, s, { stroke = '#000', fill = null, lw = 3 } = {}) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineWidth = lw; ctx.strokeStyle = stroke;
  ctx.beginPath();
  ctx.moveTo(-s * 0.45, -s); ctx.lineTo(s * 0.45, -s);
  ctx.moveTo(-s * 0.45, s); ctx.lineTo(s * 0.45, s);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-s * 0.36, -s); ctx.bezierCurveTo(-s * 0.36, -s * 0.3, -s * 0.06, -s * 0.15, -s * 0.06, 0);
  ctx.bezierCurveTo(-s * 0.06, s * 0.15, -s * 0.36, s * 0.3, -s * 0.36, s);
  ctx.moveTo(s * 0.36, -s); ctx.bezierCurveTo(s * 0.36, -s * 0.3, s * 0.06, -s * 0.15, s * 0.06, 0);
  ctx.bezierCurveTo(s * 0.06, s * 0.15, s * 0.36, s * 0.3, s * 0.36, s);
  ctx.stroke();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.moveTo(-s * 0.2, s * 0.95); ctx.quadraticCurveTo(0, s * 0.4, s * 0.2, s * 0.95); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-s * 0.25, -s * 0.5); ctx.lineTo(s * 0.25, -s * 0.5); ctx.lineTo(0, -s * 0.05); ctx.fill();
  }
  ctx.restore();
}

/** Carved stone cartouche with hourglass and laurels (normal-mapped plane). */
export function emblemPanel(mats, { w = 1.0, h = 0.8 } = {}) {
  const S = 256;
  const { c, ctx } = canvas(S, Math.round(S * h / w));
  const H = c.height;
  ctx.fillStyle = '#7a7366'; ctx.fillRect(0, 0, S, H);
  const hc = canvas(S, H); const hx = hc.ctx;
  hx.fillStyle = '#808080'; hx.fillRect(0, 0, S, H);
  // oval frame
  for (const [k, col] of [[ctx, 'rgba(30,26,20,0.55)'], [hx, '#e0e0e0']]) {
    k.lineWidth = 9; k.strokeStyle = col;
    k.beginPath(); k.ellipse(S / 2, H / 2, S * 0.3, H * 0.4, 0, 0, Math.PI * 2); k.stroke();
    drawHourglass(k, S / 2, H / 2, H * 0.22, { stroke: col, lw: 7 });
    // laurels
    for (const side of [-1, 1]) for (let i = 0; i < 7; i++) {
      const a = Math.PI / 2 + side * (0.5 + i * 0.32);
      const x = S / 2 + Math.cos(a) * S * 0.38, y = H / 2 + Math.sin(a) * H * 0.42;
      k.save(); k.translate(x, y); k.rotate(a + side * 0.8);
      k.beginPath(); k.ellipse(0, 0, 10, 4, 0, 0, Math.PI * 2);
      k.fillStyle = col; k.fill(); k.restore();
    }
  }
  // grime
  const n = fbm(S, H, 4, 4, 9);
  const img = ctx.getImageData(0, 0, S, H);
  for (let i = 0; i < S * H; i++) { const k = 0.7 + n[i] * 0.5; img.data[i * 4] *= k; img.data[i * 4 + 1] *= k; img.data[i * 4 + 2] *= k; }
  ctx.putImageData(img, 0, 0);
  // normal map from height canvas
  const hd = hx.getImageData(0, 0, S, H).data;
  const nm = canvas(S, H); const nimg = nm.ctx.createImageData(S, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x;
    const l = hd[(y * S + Math.max(0, x - 1)) * 4], r = hd[(y * S + Math.min(S - 1, x + 1)) * 4];
    const u = hd[(Math.max(0, y - 1) * S + x) * 4], d = hd[(Math.min(H - 1, y + 1) * S + x) * 4];
    const nx = -(r - l) / 255 * 3, ny = (d - u) / 255 * 3, len = Math.hypot(nx, ny, 1);
    nimg.data[i * 4] = (nx / len * 0.5 + 0.5) * 255; nimg.data[i * 4 + 1] = (ny / len * 0.5 + 0.5) * 255; nimg.data[i * 4 + 2] = (1 / len * 0.5 + 0.5) * 255; nimg.data[i * 4 + 3] = 255;
  }
  nm.ctx.putImageData(nimg, 0, 0);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex(c), normalMap: tex(nm.c, false), roughness: 0.95 }));
  m.receiveShadow = true;
  return m;
}

/** Hanging cloth banner with hourglass, gently waving geometry. */
export function banner(mats, { w = 1.1, h = 2.4 } = {}) {
  const S = 256;
  const { c, ctx } = canvas(S, Math.round(S * h / w));
  const H = c.height;
  const n = fbm(S, H, 6, 4, 33);
  ctx.fillStyle = '#4a1c18'; ctx.fillRect(0, 0, S, H);
  ctx.strokeStyle = '#8c7448'; ctx.lineWidth = 3; ctx.strokeRect(14, 14, S - 28, H - 60);
  drawHourglass(ctx, S / 2, H * 0.38, S * 0.22, { stroke: '#9a8456', lw: 5, fill: 'rgba(154,132,86,0.6)' });
  ctx.beginPath(); ctx.arc(S / 2, H * 0.38, S * 0.32, 0, Math.PI * 2); ctx.stroke();
  // tattered bottom
  ctx.globalCompositeOperation = 'destination-out';
  const rng = mulberry32(4);
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= S; x += 8) ctx.lineTo(x, H - 30 - rng() * 30 - (x % 64 === 0 ? 20 : 0));
  ctx.lineTo(S, H); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  const img = ctx.getImageData(0, 0, S, H);
  for (let i = 0; i < S * H; i++) { const k = 0.65 + n[i] * 0.55; img.data[i * 4] *= k; img.data[i * 4 + 1] *= k; img.data[i * 4 + 2] *= k; }
  ctx.putImageData(img, 0, 0);
  const geo = new THREE.PlaneGeometry(w, h, 10, 20);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.sin(x * 9 + y * 1.5) * 0.025 * (0.5 - y / h)); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex(c), roughness: 1, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }));
  m.castShadow = true; m.receiveShadow = true;
  const g = new THREE.Group(); g.add(m);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, w + 0.2, 8), mats.bronze);
  rod.rotation.z = Math.PI / 2; rod.position.y = h / 2 + 0.02; g.add(rod);
  return g;
}

/** Ivy / creeper growing on walls (alpha-tested plane). */
export function ivy(mats, { w = 1.6, h = 3, seed = 1 } = {}) {
  const S = 256;
  const { c, ctx } = canvas(S, Math.round(S * h / w));
  const H = c.height;
  const rng = mulberry32(seed);
  const leaf = (x, y, s, a) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    const g = 40 + rng() * 30;
    ctx.fillStyle = `rgb(${g * 0.75},${g},${g * 0.55})`;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(s, -s * 0.6, 0, -s * 1.6); ctx.quadraticCurveTo(-s, -s * 0.6, 0, 0); ctx.fill();
    ctx.restore();
  };
  const vine = (x, y, len, a, depth) => {
    ctx.strokeStyle = '#2b2a1c'; ctx.lineWidth = Math.max(1, 3 - depth);
    for (let i = 0; i < len; i++) {
      const nx = x + Math.cos(a) * 6, ny = y + Math.sin(a) * 6;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(nx, ny); ctx.stroke();
      x = nx; y = ny; a += (rng() - 0.5) * 0.5;
      if (rng() < 0.5) leaf(x, y, 5 + rng() * 6, rng() * 6.28);
      if (depth < 2 && rng() < 0.05) vine(x, y, len * 0.5, a + (rng() - 0.5) * 2, depth + 1);
    }
  };
  for (let i = 0; i < 4; i++) vine(rng() * S, H, 40 + rng() * 40, -Math.PI / 2 + (rng() - 0.5) * 0.6, 0);
  for (let i = 0; i < 2; i++) vine(rng() * S, 0, 20 + rng() * 30, Math.PI / 2 + (rng() - 0.5) * 0.8, 1);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex(c), alphaTest: 0.4, roughness: 0.9, side: THREE.DoubleSide }));
  m.receiveShadow = true;
  return m;
}

/** Old globe on a wooden stand with brass meridian. */
export function globe(mats) {
  const S = 256;
  const { c, ctx } = canvas(S * 2, S);
  const n = fbm(S * 2, S, 4, 5, 77);
  const img = ctx.createImageData(S * 2, S);
  for (let i = 0; i < n.length; i++) {
    const land = n[i] > 0.52;
    const k = 0.8 + n[i] * 0.3;
    img.data[i * 4] = (land ? 130 : 92) * k; img.data[i * 4 + 1] = (land ? 108 : 86) * k; img.data[i * 4 + 2] = (land ? 70 : 64) * k; img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  ctx.strokeStyle = 'rgba(40,30,20,0.4)';
  for (let x = 0; x < S * 2; x += S / 6) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, S); ctx.stroke(); }
  for (let y = 0; y < S; y += S / 8) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(S * 2, y); ctx.stroke(); }
  const g = new THREE.Group();
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 20), new THREE.MeshStandardMaterial({ map: tex(c), roughness: 0.55 }));
  sphere.position.y = 0.78; sphere.rotation.z = 0.41; sphere.castShadow = true; g.add(sphere);
  const mer = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.008, 6, 40, Math.PI * 1.4), mats.brass);
  mer.position.y = 0.78; mer.rotation.set(0, Math.PI / 2, -0.4); g.add(mer);
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.5, 12), mats.wood); stand.position.y = 0.33; stand.castShadow = true; g.add(stand);
  for (let i = 0; i < 3; i++) {
    const leg = boxMesh(mats.wood, 0.04, 0.03, 0.3, Math.cos(i * 2.09) * 0.12, 0.05, Math.sin(i * 2.09) * 0.12);
    leg.rotation.y = -i * 2.09 + Math.PI / 2; g.add(leg);
  }
  return g;
}

/** Brass telescope on a wooden tripod. */
export function telescope(mats) {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const a = i * 2.09;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 1.35, 8), mats.wood);
    leg.position.set(Math.cos(a) * 0.22, 0.64, Math.sin(a) * 0.22);
    leg.rotation.set(Math.sin(a) * 0.32, 0, -Math.cos(a) * 0.32);
    leg.castShadow = true; g.add(leg);
  }
  const head = new THREE.Group(); head.position.y = 1.3; head.rotation.z = 0.35; g.add(head);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 1.0, 20), mats.brass);
  tube.rotation.z = Math.PI / 2; tube.castShadow = true; head.add(tube);
  const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.22, 14), mats.brass);
  eye.rotation.z = Math.PI / 2; eye.position.x = -0.58; head.add(eye);
  for (const x of [-0.3, 0.1, 0.45]) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.006, 6, 20), mats.bronze);
    r.rotation.y = Math.PI / 2; r.position.x = x; head.add(r);
  }
  return g;
}

/** Hanging industrial pendant lamp; returns { group, bulb }. */
export function pendantLamp(mats, cable = 2) {
  const g = new THREE.Group();
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, cable, 6), mats.black); c.position.y = cable / 2; g.add(c);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.17, 28, 1, true), new THREE.MeshStandardMaterial({ color: 0x1c1d1b, metalness: 0.6, roughness: 0.5, side: THREE.DoubleSide }));
  shade.position.y = -0.02; shade.castShadow = true; g.add(shade);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.08, 12), mats.black); cap.position.y = 0.09; g.add(cap);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 10), new THREE.MeshBasicMaterial({ color: 0xffd9a0 }));
  bulb.position.y = -0.08; g.add(bulb);
  return { group: g, bulb };
}

/** Drapery cloth draped over a cabinet edge. */
export function drape(mats, { w = 0.9, h = 1.0, color = 0x4a1a18 } = {}) {
  const geo = new THREE.PlaneGeometry(w, h, 12, 16);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    const fold = Math.sin(x * 22) * 0.03 * (0.5 - y / h) + Math.sin(x * 7 + y * 3) * 0.02;
    p.setZ(i, fold + (y < -h * 0.35 ? (-h * 0.35 - y) * 0.6 : 0));
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide, map: mats.carpet.map }));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
