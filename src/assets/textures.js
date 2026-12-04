import * as THREE from 'three';

/**
 * Procedural texture library.
 *
 * No third-party bitmap is shipped yet: every surface is painted at load time
 * (seeded, tileable, with matching normal + roughness maps). Each generator can
 * be replaced by a real CC0 PBR set later through `assets/manifest.js` without
 * touching scene code — scene code only asks for `textures.get('plaster')`.
 */

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  return { c, ctx, w, h };
}

const fieldCache = new Map();

/** Tileable fractal value noise in [0,1]. */
export function fbm(w, h, period, octaves, seed, persistence = 0.5) {
  const key = `${w}x${h}:${period}:${octaves}:${seed}:${persistence}`;
  if (fieldCache.has(key)) return fieldCache.get(key);
  const out = new Float32Array(w * h);
  let amp = 1, total = 0;
  for (let o = 0; o < octaves; o++) {
    const px = Math.max(1, Math.round(period * (2 ** o)));
    const py = Math.max(1, Math.round(period * (2 ** o) * (h / w)));
    const rng = mulberry32(seed * 977 + o * 131);
    const lat = new Float32Array(px * py);
    for (let i = 0; i < lat.length; i++) lat[i] = rng();
    const sx = px / w, sy = py / h;
    for (let y = 0; y < h; y++) {
      const fy = y * sy; const y0 = Math.floor(fy); const ty = fy - y0;
      const wy = ty * ty * (3 - 2 * ty);
      const r0 = (y0 % py) * px, r1 = ((y0 + 1) % py) * px;
      for (let x = 0; x < w; x++) {
        const fx = x * sx; const x0 = Math.floor(fx); const tx = fx - x0;
        const wx = tx * tx * (3 - 2 * tx);
        const c0 = x0 % px, c1 = (x0 + 1) % px;
        const a = lat[r0 + c0] + (lat[r0 + c1] - lat[r0 + c0]) * wx;
        const b = lat[r1 + c0] + (lat[r1 + c1] - lat[r1 + c0]) * wx;
        out[y * w + x] += (a + (b - a) * wy) * amp;
      }
    }
    total += amp; amp *= persistence;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  fieldCache.set(key, out);
  return out;
}

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

function heightToNormal(height, w, h, strength) {
  const { c, ctx } = makeCanvas(w, h);
  const img = ctx.createImageData(w, h);
  const d = img.data;
  for (let y = 0; y < h; y++) {
    const ym = ((y - 1 + h) % h) * w, yp = ((y + 1) % h) * w, yr = y * w;
    for (let x = 0; x < w; x++) {
      const xm = (x - 1 + w) % w, xp = (x + 1) % w;
      const dx = (height[yr + xp] - height[yr + xm]) * strength;
      const dy = (height[yp + x] - height[ym + x]) * strength;
      let nx = -dx, ny = dy, nz = 1;
      const l = Math.hypot(nx, ny, nz);
      const i = (yr + x) * 4;
      d[i] = (nx / l * 0.5 + 0.5) * 255;
      d[i + 1] = (ny / l * 0.5 + 0.5) * 255;
      d[i + 2] = (nz / l * 0.5 + 0.5) * 255;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function grayCanvas(values, w, h) {
  const { c, ctx } = makeCanvas(w, h);
  const img = ctx.createImageData(w, h);
  for (let i = 0; i < values.length; i++) {
    const v = clamp01(values[i]) * 255;
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function readHeight(ctx, w, h) {
  const d = ctx.getImageData(0, 0, w, h).data;
  const out = new Float32Array(w * h);
  for (let i = 0; i < out.length; i++) out[i] = d[i * 4] / 255;
  return out;
}

function toTexture(canvas, color = true) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

function pack(colorCanvas, height, rough, w, h, normalStrength) {
  return {
    map: toTexture(colorCanvas, true),
    normalMap: toTexture(heightToNormal(height, w, h, normalStrength), false),
    roughnessMap: rough ? toTexture(grayCanvas(rough, w, h), false) : null,
    canvas: colorCanvas,
  };
}

function drawCrack(ctxs, rng, x, y, len, angle, width, depth = 0) {
  let a = angle;
  for (let i = 0; i < len; i++) {
    const step = 3 + rng() * 6;
    const nx = x + Math.cos(a) * step, ny = y + Math.sin(a) * step;
    for (const [ctx, style, mult] of ctxs) {
      ctx.strokeStyle = style;
      ctx.lineWidth = Math.max(0.6, width * mult * (1 - i / len * 0.7));
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(nx, ny); ctx.stroke();
    }
    x = nx; y = ny;
    a += (rng() - 0.5) * 0.9;
    if (depth < 2 && rng() < 0.06) drawCrack(ctxs, rng, x, y, len * 0.4, a + (rng() - 0.5) * 2, width * 0.6, depth + 1);
  }
}

// ---------------------------------------------------------------------------
// generators — each returns { map, normalMap, roughnessMap }
// ---------------------------------------------------------------------------
const generators = {
  plaster(S, seed = 11) {
    const { c, ctx } = makeCanvas(S);
    const H = makeCanvas(S);
    const rng = mulberry32(seed);
    ctx.fillStyle = '#827a6c'; ctx.fillRect(0, 0, S, S);
    H.ctx.fillStyle = '#808080'; H.ctx.fillRect(0, 0, S, S);
    // chipped patches revealing older layers
    for (let i = 0; i < 7; i++) {
      const x = rng() * S, y = rng() * S, r = 8 + rng() * S * 0.06;
      ctx.fillStyle = rng() < 0.5 ? '#6d6253' : '#7a5f4c';
      H.ctx.fillStyle = '#505050';
      for (const k of [ctx, H.ctx]) {
        k.beginPath();
        for (let a = 0; a < Math.PI * 2; a += 0.4) {
          const rr = r * (0.6 + rng() * 0.6);
          k.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.7);
        }
        k.closePath(); k.fill();
      }
    }
    // cracks
    ctx.lineCap = H.ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      drawCrack([[ctx, 'rgba(38,32,26,0.85)', 1], [H.ctx, '#1a1a1a', 1.6]], rng,
        rng() * S, rng() * S, 20 + rng() * 40, rng() * Math.PI * 2, 1.4 + rng());
    }
    const height = readHeight(H.ctx, S, S);
    const n1 = fbm(S, S, 4, 6, seed), n2 = fbm(S, S, 16, 4, seed + 3), n3 = fbm(S, S, 2, 3, seed + 7);
    const img = ctx.getImageData(0, 0, S, S); const d = img.data;
    const rough = new Float32Array(S * S);
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const i = y * S + x;
        // water streaks: vertical, from top
        const streak = Math.max(0, n3[i] - 0.45) * 2.2 * (1 - y / S) ** 0.5;
        const mott = (n1[i] - 0.5) * 0.5 + (n2[i] - 0.5) * 0.18;
        const k = 1 + mott - streak * 0.45;
        d[i * 4] *= k; d[i * 4 + 1] *= k * 0.99; d[i * 4 + 2] *= k * 0.96;
        height[i] = height[i] * 0.7 + n2[i] * 0.2 + n1[i] * 0.1;
        rough[i] = 0.82 + n2[i] * 0.15;
      }
    }
    ctx.putImageData(img, 0, 0);
    return pack(c, height, rough, S, S, 3.2);
  },

  stone(S, seed = 23) {
    const { c, ctx } = makeCanvas(S);
    const H = makeCanvas(S);
    const rng = mulberry32(seed);
    const rows = 4, rh = S / rows, mortar = Math.max(2, S / 180);
    ctx.fillStyle = '#3d3a34'; ctx.fillRect(0, 0, S, S);
    H.ctx.fillStyle = '#000'; H.ctx.fillRect(0, 0, S, S);
    for (let r = 0; r < rows; r++) {
      let x = -rng() * S * 0.3;
      while (x < S) {
        const w = S * (0.28 + rng() * 0.3);
        const tone = 92 + rng() * 34;
        const warm = rng() * 10;
        ctx.fillStyle = `rgb(${tone + warm},${tone + warm * 0.6},${tone - 6})`;
        const rect = [x + mortar, r * rh + mortar, w - mortar * 2, rh - mortar * 2];
        // wrap horizontally for tiling
        for (const off of [0, -S, S]) {
          ctx.fillRect(rect[0] + off, rect[1], rect[2], rect[3]);
          const g = H.ctx.createLinearGradient(0, rect[1], 0, rect[1] + rect[3]);
          g.addColorStop(0, '#9a9a9a'); g.addColorStop(0.12, '#dedede'); g.addColorStop(0.88, '#d8d8d8'); g.addColorStop(1, '#8a8a8a');
          H.ctx.fillStyle = g; H.ctx.fillRect(rect[0] + off, rect[1], rect[2], rect[3]);
        }
        x += w;
      }
    }
    ctx.lineCap = H.ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) drawCrack([[ctx, 'rgba(30,26,22,0.8)', 1], [H.ctx, '#202020', 1.4]], rng, rng() * S, rng() * S, 14 + rng() * 20, rng() * 6.28, 1.2);
    const height = readHeight(H.ctx, S, S);
    const n1 = fbm(S, S, 8, 5, seed), n2 = fbm(S, S, 32, 3, seed + 1), n3 = fbm(S, S, 3, 3, seed + 5);
    const img = ctx.getImageData(0, 0, S, S); const d = img.data;
    const rough = new Float32Array(S * S);
    for (let i = 0; i < S * S; i++) {
      const k = 0.78 + n1[i] * 0.35 + (n2[i] - 0.5) * 0.25 - Math.max(0, n3[i] - 0.55) * 0.6;
      d[i * 4] *= k; d[i * 4 + 1] *= k; d[i * 4 + 2] *= k * 0.97;
      height[i] = height[i] * 0.75 + n2[i] * 0.15 + n1[i] * 0.1;
      rough[i] = 0.75 + n2[i] * 0.2;
    }
    ctx.putImageData(img, 0, 0);
    return pack(c, height, rough, S, S, 4);
  },

  woodFloor(S, seed = 37) {
    const { c, ctx } = makeCanvas(S);
    const rng = mulberry32(seed);
    const planks = 6, ph = S / planks;
    const grainN = fbm(S, S, 3, 5, seed);
    const fine = fbm(S, S, 64, 2, seed + 2);
    const wear = fbm(S, S, 2, 4, seed + 9);
    const img = ctx.createImageData(S, S); const d = img.data;
    const height = new Float32Array(S * S);
    const rough = new Float32Array(S * S);
    // plank segments with end joints
    const joints = [];
    for (let p = 0; p < planks; p++) {
      const segs = []; let x = rng() * S;
      for (let k = 0; k < 2; k++) { segs.push(x % S); x += S * (0.45 + rng() * 0.3); }
      joints.push({ segs, tone: rng(), freq: 30 + rng() * 40, phase: rng() * 100 });
    }
    for (let y = 0; y < S; y++) {
      const p = Math.floor(y / ph); const J = joints[p];
      const vy = (y % ph) / ph;
      for (let x = 0; x < S; x++) {
        const i = y * S + x;
        // which segment along the plank → different board tone
        let seg = 0; for (const s of J.segs) if (x > s) seg++;
        const boardTone = (J.tone + seg * 0.37) % 1;
        const g = Math.sin((vy * J.freq + grainN[i] * 18 + J.phase + seg * 7) ) * 0.5 + 0.5;
        const ring = g ** 3;
        let r = 66 + boardTone * 26 - ring * 18;
        let gg = 47 + boardTone * 18 - ring * 13;
        let b = 33 + boardTone * 10 - ring * 9;
        const f = (fine[i] - 0.5) * 18;
        const w = Math.max(0, wear[i] - 0.5) * 50; // walked paths lighter/duller
        r += f + w; gg += f * 0.8 + w * 0.8; b += f * 0.6 + w * 0.55;
        // seams
        let hgt = 0.75 + ring * 0.08 + fine[i] * 0.05;
        const edge = Math.min(vy, 1 - vy) * ph;
        let dx = S; for (const s of J.segs) dx = Math.min(dx, Math.abs(x - s));
        if (edge < 1.6 || dx < 1.4) { r *= 0.35; gg *= 0.35; b *= 0.35; hgt = 0.1; }
        else if (edge < 3.5) { hgt -= 0.1; }
        d[i * 4] = r; d[i * 4 + 1] = gg; d[i * 4 + 2] = b; d[i * 4 + 3] = 255;
        height[i] = hgt;
        rough[i] = 0.62 + fine[i] * 0.2 + w * 0.004;
      }
    }
    ctx.putImageData(img, 0, 0);
    return pack(c, height, rough, S, S, 3);
  },

  woodDark(S, seed = 41, planks = 0) {
    const { c, ctx } = makeCanvas(S);
    const n = fbm(S, S, 2, 5, seed), fine = fbm(S, S, 48, 2, seed + 1), blot = fbm(S, S, 4, 3, seed + 4);
    const img = ctx.createImageData(S, S); const d = img.data;
    const height = new Float32Array(S * S), rough = new Float32Array(S * S);
    const rng = mulberry32(seed);
    const tones = Array.from({ length: Math.max(1, planks) }, () => rng());
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const i = y * S + x;
        const pi = planks ? Math.floor(x / (S / planks)) : 0;
        const g = Math.sin(x / S * 60 + n[i] * 22 + pi * 13) * 0.5 + 0.5;
        const ring = g ** 4;
        const tone = tones[pi] * 10;
        let r = 58 + tone - ring * 20, gg = 40 + tone * 0.7 - ring * 14, b = 28 + tone * 0.4 - ring * 9;
        const f = (fine[i] - 0.5) * 14 - Math.max(0, blot[i] - 0.6) * 40;
        r += f; gg += f * 0.8; b += f * 0.6;
        let hgt = 0.6 + ring * 0.1 + fine[i] * 0.08;
        if (planks) {
          const px = (x % (S / planks)) / (S / planks);
          if (px < 0.01 || px > 0.99) { r *= 0.3; gg *= 0.3; b *= 0.3; hgt = 0.1; }
        }
        d[i * 4] = r; d[i * 4 + 1] = gg; d[i * 4 + 2] = b; d[i * 4 + 3] = 255;
        height[i] = hgt; rough[i] = 0.55 + fine[i] * 0.25;
      }
    }
    ctx.putImageData(img, 0, 0);
    return pack(c, height, rough, S, S, 2.5);
  },

  wainscot(S, seed = 53) {
    // Wood panelling: tiles horizontally, one tile = one raised panel.
    const base = generators.woodDark(S, seed);
    const { c, ctx } = makeCanvas(S);
    ctx.drawImage(base.canvas, 0, 0);
    const H = makeCanvas(S);
    H.ctx.fillStyle = '#9a9a9a'; H.ctx.fillRect(0, 0, S, S);
    const m = S * 0.12;
    // panel field (raised) with bevel
    for (let k = 0; k < 10; k++) {
      const v = 120 + k * 10; const inset = m + k * (S * 0.006);
      H.ctx.fillStyle = `rgb(${v},${v},${v})`;
      H.ctx.fillRect(inset, inset, S - inset * 2, S - inset * 2);
    }
    H.ctx.fillStyle = '#5a5a5a'; H.ctx.fillRect(0, 0, S, S * 0.02); H.ctx.fillRect(0, S * 0.98, S, S * 0.02);
    // darken grooves in color too
    ctx.strokeStyle = 'rgba(15,10,6,0.6)'; ctx.lineWidth = S * 0.008;
    ctx.strokeRect(m, m, S - m * 2, S - m * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(m, m, S - 2 * m, S - 2 * m);
    const height = readHeight(H.ctx, S, S);
    const rough = new Float32Array(S * S).fill(0.6);
    return pack(c, height, rough, S, S, 6);
  },

  paper(S, seed = 61) {
    const { c, ctx } = makeCanvas(S);
    const n = fbm(S, S, 3, 5, seed), fib = fbm(S, S, 96, 2, seed + 1), fox = fbm(S, S, 10, 3, seed + 2);
    const img = ctx.createImageData(S, S); const d = img.data;
    const height = new Float32Array(S * S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = y * S + x;
      const ex = Math.min(x, S - x, y, S - y) / S;
      const edge = Math.max(0, 0.08 - ex) * 4;
      const spot = Math.max(0, fox[i] - 0.68) * 2.5;
      const k = 1 - (n[i] - 0.5) * 0.12 - edge - spot * 0.5 + (fib[i] - 0.5) * 0.06;
      d[i * 4] = 214 * k; d[i * 4 + 1] = 199 * k; d[i * 4 + 2] = 164 * k; d[i * 4 + 3] = 255;
      height[i] = fib[i] * 0.3 + n[i] * 0.2;
    }
    ctx.putImageData(img, 0, 0);
    return pack(c, height, null, S, S, 1.2);
  },

  iron(S, seed = 71) {
    const { c, ctx } = makeCanvas(S);
    const n = fbm(S, S, 6, 5, seed), r2 = fbm(S, S, 12, 4, seed + 3);
    const img = ctx.createImageData(S, S); const d = img.data;
    const height = new Float32Array(S * S), rough = new Float32Array(S * S);
    for (let i = 0; i < S * S; i++) {
      const rust = clamp01((r2[i] - 0.52) * 4);
      const base = 52 + n[i] * 30;
      d[i * 4] = base * (1 - rust) + (88 + n[i] * 30) * rust;
      d[i * 4 + 1] = base * (1 - rust) + (56 + n[i] * 16) * rust;
      d[i * 4 + 2] = base * 1.02 * (1 - rust) + (38) * rust;
      d[i * 4 + 3] = 255;
      height[i] = n[i] * 0.5 + rust * 0.3; rough[i] = 0.45 + rust * 0.5;
    }
    ctx.putImageData(img, 0, 0);
    return pack(c, height, rough, S, S, 2);
  },

  bronze(S, seed = 79) {
    const { c, ctx } = makeCanvas(S);
    const n = fbm(S, S, 5, 5, seed), p = fbm(S, S, 9, 4, seed + 1);
    const img = ctx.createImageData(S, S); const d = img.data;
    const height = new Float32Array(S * S), rough = new Float32Array(S * S);
    for (let i = 0; i < S * S; i++) {
      const pat = clamp01((p[i] - 0.5) * 3);
      const k = 0.8 + n[i] * 0.4;
      d[i * 4] = (112 * (1 - pat) + 82 * pat) * k;
      d[i * 4 + 1] = (86 * (1 - pat) + 86 * pat) * k;
      d[i * 4 + 2] = (52 * (1 - pat) + 66 * pat) * k;
      d[i * 4 + 3] = 255;
      height[i] = n[i]; rough[i] = 0.4 + pat * 0.4;
    }
    ctx.putImageData(img, 0, 0);
    return pack(c, height, rough, S, S, 1.5);
  },

  marble(S, seed = 89) {
    const { c, ctx } = makeCanvas(S);
    const n = fbm(S, S, 3, 6, seed), dirt = fbm(S, S, 6, 4, seed + 2);
    const img = ctx.createImageData(S, S); const d = img.data;
    const height = new Float32Array(S * S), rough = new Float32Array(S * S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = y * S + x;
      const v = Math.abs(Math.sin((x / S) * 8 + n[i] * 12));
      const vein = (1 - v) ** 10;
      const g = Math.max(0, dirt[i] - 0.45) * 0.6;
      const base = 172 - vein * 60 - g * 90;
      d[i * 4] = base + 6; d[i * 4 + 1] = base + 2; d[i * 4 + 2] = base - 6; d[i * 4 + 3] = 255;
      height[i] = n[i] * 0.3 + dirt[i] * 0.2; rough[i] = 0.5 + g;
    }
    ctx.putImageData(img, 0, 0);
    return pack(c, height, rough, S, S, 1);
  },

  plastic(S, seed = 97) {
    const { c, ctx } = makeCanvas(S);
    const n = fbm(S, S, 4, 4, seed), fine = fbm(S, S, 80, 2, seed + 1);
    const img = ctx.createImageData(S, S); const d = img.data;
    const height = new Float32Array(S * S), rough = new Float32Array(S * S);
    for (let i = 0; i < S * S; i++) {
      const g = Math.max(0, n[i] - 0.55) * 0.5;
      const k = 1 - g + (fine[i] - 0.5) * 0.04;
      d[i * 4] = 196 * k; d[i * 4 + 1] = 186 * k; d[i * 4 + 2] = 160 * k; d[i * 4 + 3] = 255;
      height[i] = fine[i] * 0.4; rough[i] = 0.55 + g;
    }
    ctx.putImageData(img, 0, 0);
    return pack(c, height, rough, S, S, 0.8);
  },

  /** Polished concrete / cast floor (2026 + 2046 wings, built lazily). */
  concrete(S, seed = 131) {
    const { c, ctx } = makeCanvas(S);
    const n = fbm(S, S, 3, 6, seed), fine = fbm(S, S, 64, 2, seed + 1), spots = fbm(S, S, 12, 3, seed + 2);
    const img = ctx.createImageData(S, S); const d = img.data;
    const height = new Float32Array(S * S), rough = new Float32Array(S * S);
    for (let i = 0; i < S * S; i++) {
      const pit = spots[i] > 0.72 ? (spots[i] - 0.72) * 2 : 0;
      const k = 0.82 + (n[i] - 0.5) * 0.35 + (fine[i] - 0.5) * 0.08 - pit * 0.4;
      d[i * 4] = 118 * k; d[i * 4 + 1] = 120 * k; d[i * 4 + 2] = 122 * k; d[i * 4 + 3] = 255;
      height[i] = fine[i] * 0.3 + n[i] * 0.2 - pit; rough[i] = 0.55 + (n[i] - 0.5) * 0.3 + pit;
    }
    ctx.putImageData(img, 0, 0);
    return pack(c, height, rough, S, S, 0.6);
  },

  /** Large dark stone tiles with thin joints (2046 floor + map corridors). */
  tiles(S, seed = 149) {
    const { c, ctx } = makeCanvas(S);
    const n = fbm(S, S, 4, 5, seed), fine = fbm(S, S, 96, 2, seed + 1);
    const img = ctx.createImageData(S, S); const d = img.data;
    const height = new Float32Array(S * S), rough = new Float32Array(S * S);
    const cells = 2, cw = S / cells, joint = Math.max(1, S / 256);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = y * S + x;
      const jx = (x % cw) < joint || (x % cw) > cw - joint, jy = (y % cw) < joint || (y % cw) > cw - joint;
      const j = jx || jy;
      const tone = 0.85 + (n[i] - 0.5) * 0.25 + (fine[i] - 0.5) * 0.05 + (((Math.floor(x / cw) + Math.floor(y / cw) * 3) % 4) - 1.5) * 0.02;
      const v = j ? 30 : 74 * tone;
      d[i * 4] = v; d[i * 4 + 1] = v * 1.02; d[i * 4 + 2] = v * 1.06; d[i * 4 + 3] = 255;
      height[i] = j ? 0 : 0.6 + fine[i] * 0.2; rough[i] = j ? 0.9 : 0.32 + (n[i] - 0.5) * 0.2;
    }
    ctx.putImageData(img, 0, 0);
    return pack(c, height, rough, S, S, 1);
  },

  carpet(S, seed = 103) {
    const { c, ctx } = makeCanvas(S);
    const n = fbm(S, S, 6, 4, seed), fib = fbm(S, S, 128, 1, seed + 1), wear = fbm(S, S, 2, 3, seed + 5);
    const img = ctx.createImageData(S, S); const d = img.data;
    const height = new Float32Array(S * S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = y * S + x;
      // tiles along y; border near u edges
      const u = x / S;
      const border = u < 0.1 || u > 0.9;
      const stripe = (u > 0.12 && u < 0.14) || (u > 0.86 && u < 0.88);
      const diamond = Math.abs(((y / S) * 4) % 1 - 0.5) + Math.abs(u - 0.5) < 0.18;
      let r = 72, g = 34, b = 30; // muted oxblood
      if (border) { r = 46; g = 44; b = 32; }
      if (stripe) { r = 120; g = 100; b = 64; }
      if (diamond) { r = 58; g = 54; b = 38; }
      const w = Math.max(0, wear[i] - 0.45) * 1.2;
      const k = 0.85 + (n[i] - 0.5) * 0.3 + (fib[i] - 0.5) * 0.2;
      d[i * 4] = (r * (1 - w) + 70 * w) * k; d[i * 4 + 1] = (g * (1 - w) + 62 * w) * k; d[i * 4 + 2] = (b * (1 - w) + 52 * w) * k; d[i * 4 + 3] = 255;
      height[i] = fib[i];
    }
    ctx.putImageData(img, 0, 0);
    return pack(c, height, null, S, S, 1.5);
  },
};

// ---------------------------------------------------------------------------
// Paintings — procedural "old master" canvases (no copyrighted artwork).
// ---------------------------------------------------------------------------
export function paintingTexture(kind, w = 384, h = 512, seed = 1) {
  const { c, ctx } = makeCanvas(w, h);
  const rng = mulberry32(seed);
  const n = fbm(w, h, 4, 5, seed + 11);
  if (kind === 'landscape') {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.6);
    sky.addColorStop(0, '#4a4f4c'); sky.addColorStop(0.7, '#8c8566'); sky.addColorStop(1, '#a08f64');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    for (let layer = 0; layer < 4; layer++) {
      const base = h * (0.5 + layer * 0.12);
      ctx.fillStyle = ['#4f5340', '#3e4231', '#2f3024', '#1f1f18'][layer];
      ctx.beginPath(); ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 8) ctx.lineTo(x, base - Math.sin(x / w * (3 + layer) + rng() * 0.2 + layer) * h * 0.05 - rng() * 6);
      ctx.lineTo(w, h); ctx.fill();
    }
    // tree
    ctx.fillStyle = '#1b1a14';
    ctx.fillRect(w * 0.7, h * 0.35, w * 0.025, h * 0.3);
    for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc(w * 0.71 + (rng() - 0.5) * w * 0.25, h * 0.33 + (rng() - 0.5) * h * 0.15, 6 + rng() * 16, 0, 7); ctx.fill(); }
  } else if (kind === 'portrait') {
    const bg = ctx.createRadialGradient(w / 2, h * 0.35, 10, w / 2, h / 2, h * 0.7);
    bg.addColorStop(0, '#4b4436'); bg.addColorStop(1, '#14120e');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#16130f';
    ctx.beginPath(); ctx.ellipse(w / 2, h * 0.95, w * 0.42, h * 0.38, 0, Math.PI, 0); ctx.fill();
    const face = ctx.createRadialGradient(w * 0.46, h * 0.36, 4, w / 2, h * 0.4, w * 0.2);
    face.addColorStop(0, '#9c8466'); face.addColorStop(1, '#4e3e2c');
    ctx.fillStyle = face; ctx.beginPath(); ctx.ellipse(w / 2, h * 0.4, w * 0.15, h * 0.16, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#d8ccb0'; ctx.globalAlpha = 0.5;
    ctx.beginPath(); ctx.ellipse(w / 2, h * 0.6, w * 0.13, h * 0.03, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  } else if (kind === 'stilllife') {
    ctx.fillStyle = '#1c1913'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#3a2f22'; ctx.fillRect(0, h * 0.62, w, h);
    const fruits = ['#6b5a2c', '#5c2e22', '#7d6a3b', '#4c4a2a'];
    for (let i = 0; i < 6; i++) {
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 40);
      const x = w * (0.25 + rng() * 0.5), y = h * (0.55 + rng() * 0.08), r = 20 + rng() * 26;
      g.addColorStop(0, '#b8a273'); g.addColorStop(0.3, fruits[i % 4]); g.addColorStop(1, '#16120c');
      ctx.save(); ctx.translate(x - r * 0.3, y - r * 0.3); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(r * 0.3, r * 0.3, r, 0, 7); ctx.fill(); ctx.restore();
    }
    ctx.fillStyle = '#5f5a4c'; ctx.fillRect(w * 0.35, h * 0.25, w * 0.12, h * 0.35);
  } else { // 'abstract' — technological schematics, fits the museum theme
    ctx.fillStyle = '#2a2a24'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#8a7f62'; ctx.lineWidth = 2;
    for (let i = 0; i < 18; i++) {
      ctx.beginPath(); let x = rng() * w, y = rng() * h; ctx.moveTo(x, y);
      for (let k = 0; k < 4; k++) { if (rng() < 0.5) x = rng() * w; else y = rng() * h; ctx.lineTo(x, y); }
      ctx.stroke();
      ctx.fillStyle = '#a3936b'; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill();
    }
  }
  // varnish, grime and craquelure
  const img = ctx.getImageData(0, 0, w, h); const d = img.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    const vig = 1 - Math.hypot(x / w - 0.5, y / h - 0.5) * 0.9;
    const k = (0.75 + n[i] * 0.3) * vig;
    d[i * 4] = d[i * 4] * k * 0.98 + 6; d[i * 4 + 1] = d[i * 4 + 1] * k * 0.95 + 4; d[i * 4 + 2] = d[i * 4 + 2] * k * 0.82;
  }
  ctx.putImageData(img, 0, 0);
  ctx.strokeStyle = 'rgba(10,8,5,0.35)'; ctx.lineWidth = 0.7;
  for (let i = 0; i < 260; i++) {
    const x = rng() * w, y = rng() * h;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rng() - 0.5) * 18, y + (rng() - 0.5) * 18); ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Soft radial sprite for dust motes. */
export function dustSprite() {
  const { c, ctx } = makeCanvas(32);
  const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,245,225,1)'); g.addColorStop(0.4, 'rgba(255,240,215,0.35)'); g.addColorStop(1, 'rgba(255,240,215,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Vertical gradient for faked volumetric light shafts. */
export function shaftTexture() {
  const { c, ctx } = makeCanvas(64, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(255,248,230,0.9)'); g.addColorStop(1, 'rgba(255,248,230,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 256);
  const h = ctx.createLinearGradient(0, 0, 64, 0);
  h.addColorStop(0, 'rgba(0,0,0,1)'); h.addColorStop(0.2, 'rgba(0,0,0,0)'); h.addColorStop(0.8, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = h; ctx.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Text drawn onto a small canvas (signs, labels, paper props). */
export function labelTexture(lines, { w = 512, h = 256, bg = '#cdbf9e', fg = '#2a2219', font = '28px "Special Elite", monospace', align = 'center', paper = true } = {}) {
  const { c, ctx } = makeCanvas(w, h);
  if (paper) {
    const p = textureLibrary.raw('paper');
    if (p) ctx.drawImage(p.canvas, 0, 0, w, h); else { ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h); }
  } else { ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h); }
  ctx.fillStyle = fg; ctx.font = font; ctx.textAlign = align; ctx.textBaseline = 'top';
  const lh = parseInt(font, 10) * 1.3;
  const x = align === 'center' ? w / 2 : 24;
  lines.forEach((l, i) => ctx.fillText(l, x, 20 + i * lh));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// ---------------------------------------------------------------------------
// Library (cache + async generation with progress)
// ---------------------------------------------------------------------------
class TextureLibrary {
  constructor() { this.sets = new Map(); this.size = 1024; this.anisotropy = 4; }

  configure({ size, anisotropy }) { this.size = size; this.anisotropy = anisotropy; }

  /** Generate every base set, yielding between items so a progress bar can paint. */
  async generateAll(onProgress) {
    const list = [
      ['plaster', 1], ['stone', 1], ['woodFloor', 1], ['woodDark', 0.5], ['doorWood', 0.5],
      ['wainscot', 0.5], ['paper', 0.5], ['iron', 0.25], ['bronze', 0.25], ['marble', 0.5],
      ['plastic', 0.25], ['carpet', 0.5], ['ceiling', 0.5],
    ];
    let i = 0;
    for (const [name, scale] of list) {
      await new Promise((r) => setTimeout(r, 0));
      this.build(name, Math.max(128, Math.round(this.size * scale)));
      onProgress?.(++i / list.length, name);
    }
  }

  build(name, S) {
    let set;
    switch (name) {
      case 'doorWood': set = generators.woodDark(S, 47, 5); break;
      case 'ceiling': set = generators.plaster(S, 211); break;
      default: set = generators[name](S);
    }
    for (const k of ['map', 'normalMap', 'roughnessMap']) if (set[k]) set[k].anisotropy = this.anisotropy;
    this.sets.set(name, set);
    return set;
  }

  raw(name) { return this.sets.get(name); }

  /** Get a cloned set with its own repeat so materials can tile independently. */
  get(name, repeatX = 1, repeatY = repeatX) {
    const base = this.sets.get(name) || this.build(name, this.size);
    const out = {};
    for (const k of ['map', 'normalMap', 'roughnessMap']) {
      if (!base[k]) continue;
      if (repeatX === 1 && repeatY === 1) { out[k] = base[k]; continue; }
      const t = base[k].clone(); t.repeat.set(repeatX, repeatY); t.needsUpdate = true; out[k] = t;
    }
    return out;
  }

  dispose() {
    for (const s of this.sets.values()) for (const k of ['map', 'normalMap', 'roughnessMap']) s[k]?.dispose();
    this.sets.clear(); fieldCache.clear();
  }
}

export const textureLibrary = new TextureLibrary();
