/**
 * Procedural memory cards for the recovery cinematics (Canvas 2D).
 * Original, illustrative drawings — no photographs or third-party logos.
 * Style: restrained museum palette, soft light, film grain; the overlay adds
 * the "returning memory" treatment (blur → focus, sepia → colour).
 */

const W = 960, H = 600;

function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function bg(x, a, b) {
  const g = x.createRadialGradient(W * 0.5, H * 0.45, 40, W * 0.5, H * 0.5, W * 0.75);
  g.addColorStop(0, a); g.addColorStop(1, b);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
}

function glow(x, cx, cy, r, color) {
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
}

function rr(x, px, py, w, h, r) { x.beginPath(); x.roundRect ? x.roundRect(px, py, w, h, r) : x.rect(px, py, w, h); }

function grain(x, amount = 18, seed = 7) {
  const r = rng(seed);
  const img = x.getImageData(0, 0, W, H); const d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * amount; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  x.putImageData(img, 0, 0);
}

function person(x, px, py, s, color) {
  x.fillStyle = color;
  x.beginPath(); x.arc(px, py - 52 * s, 13 * s, 0, Math.PI * 2); x.fill();
  rr(x, px - 18 * s, py - 36 * s, 36 * s, 60 * s, 14 * s); x.fill();
}

const ART = {
  awaken(x) {
    bg(x, '#3a3226', '#0c0a08');
    const r = rng(3);
    for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(230,210,170,${0.05 + r() * 0.12})`; x.beginPath(); x.arc(r() * W, r() * H, 1 + r() * 2.5, 0, Math.PI * 2); x.fill(); }
    glow(x, W / 2, H / 2, 260, 'rgba(240,215,160,0.35)');
    x.strokeStyle = 'rgba(240,220,180,0.55)'; x.lineWidth = 3;
    x.beginPath(); x.ellipse(W / 2, H / 2, 90, 130, 0, 0, Math.PI * 2); x.stroke(); // hourglass silhouette
    x.beginPath(); x.moveTo(W / 2 - 70, H / 2 - 110); x.lineTo(W / 2 + 70, H / 2 - 110); x.lineTo(W / 2, H / 2); x.lineTo(W / 2 + 70, H / 2 + 110); x.lineTo(W / 2 - 70, H / 2 + 110); x.lineTo(W / 2, H / 2); x.closePath(); x.stroke();
  },
  crt(x) {
    bg(x, '#4a4232', '#15120d');
    // desk
    x.fillStyle = '#3d2e20'; x.fillRect(0, 430, W, 170);
    // CRT
    x.fillStyle = '#cfc4a8'; rr(x, 300, 140, 360, 290, 18); x.fill();
    x.fillStyle = '#b8ad92'; rr(x, 340, 410, 280, 40, 6); x.fill();
    x.fillStyle = '#1f2a33'; rr(x, 330, 170, 300, 220, 22); x.fill();
    const g = x.createLinearGradient(330, 170, 630, 390); g.addColorStop(0, '#3b6ea5'); g.addColorStop(1, '#244a77');
    x.fillStyle = g; rr(x, 342, 182, 276, 196, 16); x.fill();
    x.fillStyle = '#3c8d3c'; x.fillRect(342, 356, 276, 22); x.fillStyle = '#4caf50'; x.fillRect(342, 356, 52, 22);
    for (let i = 0; i < 3; i++) { x.fillStyle = 'rgba(255,255,255,0.8)'; x.fillRect(360, 200 + i * 44, 26, 22); }
    // tower
    x.fillStyle = '#c9bea2'; rr(x, 690, 200, 120, 240, 8); x.fill();
    x.fillStyle = '#a99e84'; x.fillRect(705, 225, 90, 14); x.fillRect(705, 250, 90, 14);
    // keyboard
    x.fillStyle = '#d4c9ad'; x.beginPath(); x.moveTo(330, 470); x.lineTo(630, 470); x.lineTo(650, 520); x.lineTo(310, 520); x.closePath(); x.fill();
  },
  smartphone(x) {
    bg(x, '#2b3038', '#0b0d10');
    glow(x, W / 2, H / 2, 300, 'rgba(160,190,230,0.18)');
    const draw = (px, py, w, h, r, screen) => {
      x.fillStyle = '#16181c'; rr(x, px, py, w, h, r); x.fill();
      x.fillStyle = screen; rr(x, px + 8, py + 18, w - 16, h - 36, r * 0.5); x.fill();
    };
    // keypad phone → first smartphone → modern
    x.fillStyle = '#5a5e66'; rr(x, 210, 250, 90, 190, 14); x.fill(); x.fillStyle = '#8fb0a0'; x.fillRect(222, 266, 66, 56);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { x.fillStyle = '#2e3136'; x.fillRect(224 + c * 22, 336 + r * 22, 18, 16); }
    draw(400, 170, 150, 290, 22, '#2f5f8f');
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { x.fillStyle = ['#e9a13b', '#5fb36b', '#4c8fd6', '#d65c5c'][(r + c) % 4]; rr(x, 418 + c * 30, 200 + r * 38, 22, 22, 5); x.fill(); }
    draw(640, 140, 170, 340, 30, '#d9e2ea');
    x.fillStyle = '#9aa8b5'; for (let i = 0; i < 5; i++) { rr(x, 660, 190 + i * 50, 130, 34, 8); x.fill(); }
    x.strokeStyle = 'rgba(220,230,240,0.35)'; x.lineWidth = 2; x.setLineDash([6, 8]);
    x.beginPath(); x.moveTo(310, 345); x.lineTo(395, 315); x.moveTo(555, 315); x.lineTo(635, 310); x.stroke(); x.setLineDash([]);
  },
  web(x) {
    bg(x, '#1d2733', '#080b0f');
    // globe of connections
    const cx = W / 2, cy = H / 2 + 10, R = 210;
    x.strokeStyle = 'rgba(140,190,230,0.25)'; x.lineWidth = 1.5;
    for (let i = -3; i <= 3; i++) { x.beginPath(); x.ellipse(cx, cy, R * Math.cos(i * 0.4), R, 0, 0, Math.PI * 2); x.stroke(); }
    for (let i = -3; i <= 3; i++) { const yy = cy + i * 55; const rr2 = Math.sqrt(Math.max(0, R * R - (i * 55) ** 2)); x.beginPath(); x.ellipse(cx, yy, rr2, rr2 * 0.18, 0, 0, Math.PI * 2); x.stroke(); }
    const r = rng(11); const pts = [];
    for (let i = 0; i < 26; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R * 0.95; pts.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.95]); }
    x.strokeStyle = 'rgba(240,200,120,0.5)';
    for (let i = 0; i < pts.length; i++) { const j = (i * 7 + 3) % pts.length; x.beginPath(); x.moveTo(...pts[i]); x.quadraticCurveTo(cx, cy - 120, ...pts[j]); x.stroke(); }
    for (const [px, py] of pts) glow(x, px, py, 12, 'rgba(255,220,150,0.9)');
  },
  ai(x) {
    bg(x, '#1a1f2a', '#07080b');
    const layers = [4, 7, 7, 5, 2];
    const nodes = layers.map((n, li) => Array.from({ length: n }, (_, i) => [180 + li * 150, H / 2 + (i - (n - 1) / 2) * 62]));
    x.lineWidth = 1;
    for (let l = 0; l < nodes.length - 1; l++) for (const a of nodes[l]) for (const b of nodes[l + 1]) { x.strokeStyle = 'rgba(143,216,230,0.16)'; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); }
    for (const layer of nodes) for (const [px, py] of layer) { glow(x, px, py, 22, 'rgba(143,216,230,0.35)'); x.fillStyle = '#cfeff5'; x.beginPath(); x.arc(px, py, 7, 0, Math.PI * 2); x.fill(); }
  },
  assistants(x) {
    bg(x, '#1e232b', '#08090c');
    // a neutral chat window: three bubbles; names in plain text (no logos)
    x.fillStyle = 'rgba(255,255,255,0.06)'; rr(x, 200, 90, 560, 420, 22); x.fill();
    x.strokeStyle = 'rgba(255,255,255,0.12)'; x.stroke();
    const bubble = (px, py, w, label, right) => {
      x.fillStyle = right ? 'rgba(143,216,230,0.22)' : 'rgba(255,255,255,0.1)'; rr(x, px, py, w, 56, 18); x.fill();
      x.fillStyle = 'rgba(230,236,240,0.85)'; x.font = '500 22px Inter, "Segoe UI", Arial, sans-serif'; x.fillText(label, px + 22, py + 36);
    };
    bubble(460, 130, 260, '?', true);
    bubble(240, 210, 330, 'ChatGPT — 2022', false);
    bubble(240, 290, 330, 'Claude — 2023', false);
    bubble(240, 370, 330, 'Gemini — 2023', false);
    x.fillStyle = 'rgba(255,255,255,0.08)'; rr(x, 230, 450, 500, 40, 14); x.fill();
  },
  dna(x) {
    bg(x, '#20262a', '#080a0b');
    const cx = W * 0.38;
    for (let i = 0; i < 46; i++) {
      const y = 70 + i * 10.5, p = i * 0.32;
      const a = cx + Math.sin(p) * 120, b = cx - Math.sin(p) * 120;
      const front = Math.cos(p) > 0;
      if (i % 2 === 0) { x.strokeStyle = 'rgba(210,225,230,0.25)'; x.beginPath(); x.moveTo(a, y); x.lineTo(b, y); x.stroke(); }
      x.fillStyle = front ? '#9fd3c7' : '#4d6e68'; x.beginPath(); x.arc(a, y, 5.5, 0, Math.PI * 2); x.fill();
      x.fillStyle = !front ? '#e3b77b' : '#7a6243'; x.beginPath(); x.arc(b, y, 5.5, 0, Math.PI * 2); x.fill();
    }
    // vial
    x.fillStyle = 'rgba(220,235,240,0.12)'; rr(x, 640, 200, 90, 250, 30); x.fill();
    x.strokeStyle = 'rgba(220,235,240,0.5)'; x.lineWidth = 2; x.stroke();
    x.fillStyle = 'rgba(159,211,199,0.55)'; rr(x, 646, 320, 78, 124, 26); x.fill();
    x.fillStyle = '#c9d2d6'; x.fillRect(632, 178, 106, 30);
  },
  blackhole(x) {
    x.fillStyle = '#050403'; x.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2;
    for (let i = 0; i < 40; i++) {
      const a0 = i / 40 * Math.PI * 2;
      x.strokeStyle = `rgba(255,${140 + (Math.sin(a0) * 60) | 0},40,${0.25 + 0.5 * (0.5 + 0.5 * Math.sin(a0 + 1.2))})`;
      x.lineWidth = 26; x.beginPath(); x.arc(cx, cy, 150, a0, a0 + Math.PI / 20 + 0.02); x.stroke();
    }
    x.filter = 'blur(14px)'; x.globalCompositeOperation = 'lighter';
    glow(x, cx + 40, cy + 90, 160, 'rgba(255,170,60,0.35)');
    x.filter = 'none'; x.globalCompositeOperation = 'source-over';
    x.fillStyle = '#050302'; x.beginPath(); x.arc(cx, cy, 108, 0, Math.PI * 2); x.fill();
  },
  jwst(x) {
    x.fillStyle = '#05060a'; x.fillRect(0, 0, W, H);
    const r = rng(5);
    for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(255,${200 + r() * 55 | 0},${180 + r() * 75 | 0},${r() * 0.8})`; x.fillRect(r() * W, r() * H, 1.5, 1.5); }
    glow(x, 230, 160, 160, 'rgba(200,120,70,0.25)');
    // hexagonal mirror (18 segments)
    const cx = W * 0.6, cy = H / 2, s = 46;
    const hex = (hx, hy) => { x.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; x.lineTo(hx + Math.cos(a) * s * 0.95, hy + Math.sin(a) * s * 0.95); } x.closePath(); };
    const cells = [[0, 0], [1, 0], [-1, 0], [0.5, 1], [-0.5, 1], [0.5, -1], [-0.5, -1], [1.5, 1], [-1.5, 1], [1.5, -1], [-1.5, -1], [2, 0], [-2, 0], [1, 2], [0, 2], [-1, 2], [1, -2], [0, -2], [-1, -2]];
    for (const [q, rr2] of cells) {
      if (q === 0 && rr2 === 0) continue;
      const hx = cx + q * s * 1.73, hy = cy + rr2 * s * 1.5;
      const g = x.createLinearGradient(hx - s, hy - s, hx + s, hy + s); g.addColorStop(0, '#f2cf72'); g.addColorStop(1, '#9a6f24');
      x.fillStyle = g; hex(hx, hy); x.fill();
    }
    x.strokeStyle = 'rgba(200,200,210,0.6)'; x.lineWidth = 3;
    x.beginPath(); x.moveTo(cx - 120, cy + 230); x.lineTo(cx, cy - 10); x.lineTo(cx + 120, cy + 230); x.stroke();
  },
  solar(x) {
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5e7f99'); g.addColorStop(0.6, '#c9a978'); g.addColorStop(1, '#4a3c2b');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    glow(x, W * 0.78, 150, 140, 'rgba(255,235,190,0.8)');
    // wind turbines
    x.strokeStyle = 'rgba(240,240,240,0.85)'; x.lineWidth = 4;
    for (const [tx, ty, sc] of [[150, 300, 1], [260, 330, 0.7], [340, 345, 0.5]]) {
      x.beginPath(); x.moveTo(tx, ty); x.lineTo(tx, 420); x.stroke();
      for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.4; x.beginPath(); x.moveTo(tx, ty); x.lineTo(tx + Math.cos(a) * 70 * sc, ty + Math.sin(a) * 70 * sc); x.stroke(); }
    }
    // solar field
    for (let row = 0; row < 4; row++) for (let i = 0; i < 9; i++) {
      const px = 380 + i * 64 - row * 18, py = 410 + row * 42;
      x.fillStyle = '#1f3550'; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 56, py); x.lineTo(px + 48, py + 30); x.lineTo(px - 8, py + 30); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(160,200,240,0.35)'; x.lineWidth = 1; x.stroke();
    }
  },
  challenges(x) {
    bg(x, '#2a2622', '#0a0908');
    // storm clouds + candle of hope, deliberately muted
    const r = rng(17);
    for (let i = 0; i < 30; i++) { x.fillStyle = `rgba(70,70,75,${0.2 + r() * 0.3})`; x.beginPath(); x.arc(r() * W, 60 + r() * 220, 40 + r() * 80, 0, Math.PI * 2); x.fill(); }
    x.fillStyle = '#1a1714'; x.fillRect(0, 430, W, 170);
    for (let i = 0; i < 9; i++) person(x, 150 + i * 85, 470 + (i % 2) * 8, 1.1, 'rgba(30,26,22,0.95)');
    glow(x, W / 2, 420, 90, 'rgba(255,200,120,0.5)');
  },
  cooperation(x) {
    bg(x, '#2c3235', '#0b0c0d');
    glow(x, W / 2, H / 2, 280, 'rgba(240,220,180,0.18)');
    const colors = ['#d9b98a', '#9fbcc9', '#c79a8b', '#a8c49a', '#d8c7a0', '#8fa6c4', '#cfa76d'];
    for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i / 7) * Math.PI * 2; person(x, W / 2 + Math.cos(a) * 190, H / 2 + 50 + Math.sin(a) * 120, 1.2, colors[i]); }
    x.strokeStyle = 'rgba(240,220,180,0.4)'; x.lineWidth = 2;
    x.beginPath(); x.ellipse(W / 2, H / 2 + 30, 190, 120, 0, 0, Math.PI * 2); x.stroke();
    // accessibility glyph in the centre
    x.strokeStyle = 'rgba(240,230,210,0.85)'; x.lineWidth = 5;
    x.beginPath(); x.arc(W / 2, H / 2 - 10, 34, 0, Math.PI * 2); x.stroke();
    x.beginPath(); x.arc(W / 2, H / 2 - 34, 5, 0, Math.PI * 2); x.stroke();
    x.beginPath(); x.moveTo(W / 2 - 20, H / 2 - 20); x.lineTo(W / 2 + 20, H / 2 - 20); x.moveTo(W / 2, H / 2 - 22); x.lineTo(W / 2, H / 2 + 4); x.lineTo(W / 2 - 14, H / 2 + 18); x.moveTo(W / 2, H / 2 + 4); x.lineTo(W / 2 + 14, H / 2 + 18); x.stroke();
  },
  year(x, plate) {
    bg(x, '#2a241b', '#070605');
    glow(x, W / 2, H / 2, 300, 'rgba(240,210,150,0.22)');
    x.fillStyle = 'rgba(240,226,196,0.92)'; x.font = '300 180px "Cormorant Garamond", Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(plate.year, W / 2, H / 2); x.textAlign = 'start'; x.textBaseline = 'alphabetic';
  },
  // ------------------------------------------------ imagined future (labelled as such by the overlay)
  'f-map'(x) {
    bg(x, '#1b2228', '#06080a');
    x.strokeStyle = 'rgba(143,216,230,0.55)'; x.lineWidth = 6; x.lineCap = 'round';
    const path = [[120, 300], [240, 300], [240, 180], [380, 180], [380, 420], [520, 420], [520, 260], [660, 260], [660, 120], [820, 120]];
    x.beginPath(); path.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py))); x.stroke();
    for (const [px, py] of [path[2], path[4], path[6], path[8], path[9]]) glow(x, px, py, 26, 'rgba(240,210,150,0.8)');
    x.strokeStyle = 'rgba(143,216,230,0.12)'; x.lineWidth = 2;
    for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(80 + i * 70, 60); x.lineTo(80 + i * 70, 540); x.stroke(); }
  },
  'f-research'(x) {
    bg(x, '#1f2629', '#07090a');
    x.fillStyle = '#2d3539'; x.fillRect(0, 440, W, 160);
    person(x, 330, 450, 1.8, '#c9b79a');
    // floating translucent panels
    for (const [px, py, w, h] of [[430, 140, 260, 160], [560, 320, 200, 110], [180, 170, 120, 90]]) {
      x.fillStyle = 'rgba(160,215,225,0.12)'; rr(x, px, py, w, h, 10); x.fill();
      x.strokeStyle = 'rgba(160,215,225,0.5)'; x.lineWidth = 1.5; x.stroke();
      for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(200,235,240,0.35)'; x.fillRect(px + 14, py + 18 + i * (h / 5), w * (0.3 + ((i * 37) % 50) / 100), 5); }
    }
    glow(x, 560, 220, 120, 'rgba(160,215,225,0.15)');
  },
  'f-robots'(x) {
    bg(x, '#262a2e', '#0a0b0c');
    x.fillStyle = '#30363b'; x.fillRect(0, 450, W, 150);
    // humanoid assistant (white shell) beside a person
    const rx = 560, ry = 455;
    x.fillStyle = '#e7e9eb'; rr(x, rx - 38, ry - 250, 76, 120, 30); x.fill();
    x.beginPath(); x.ellipse(rx, ry - 290, 34, 40, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#1b2228'; rr(x, rx - 26, ry - 304, 52, 22, 10); x.fill();
    x.fillStyle = 'rgba(143,216,230,0.9)'; x.fillRect(rx - 16, ry - 296, 32, 5);
    x.fillStyle = '#d4d7da'; rr(x, rx - 30, ry - 130, 24, 130, 10); x.fill(); rr(x, rx + 6, ry - 130, 24, 130, 10); x.fill();
    rr(x, rx - 62, ry - 245, 20, 110, 10); x.fill(); rr(x, rx + 42, ry - 245, 20, 110, 10); x.fill();
    person(x, 380, 455, 2.0, '#b89a7a');
    glow(x, rx, ry - 200, 160, 'rgba(143,216,230,0.12)');
  },
  'f-medicine'(x) {
    bg(x, '#22292b', '#08090a');
    glow(x, W / 2, H / 2, 260, 'rgba(180,230,220,0.18)');
    // body outline with soft scan ring
    x.strokeStyle = 'rgba(200,235,230,0.6)'; x.lineWidth = 3;
    x.beginPath(); x.arc(W / 2, 150, 40, 0, Math.PI * 2); x.stroke();
    rr(x, W / 2 - 70, 200, 140, 220, 50); x.stroke();
    for (let i = 0; i < 3; i++) { x.strokeStyle = `rgba(160,220,210,${0.5 - i * 0.14})`; x.beginPath(); x.ellipse(W / 2, 300, 150 + i * 40, 26 + i * 8, 0, 0, Math.PI * 2); x.stroke(); }
    for (let i = 0; i < 5; i++) { x.fillStyle = 'rgba(200,235,230,0.22)'; rr(x, 640, 140 + i * 66, 200, 46, 8); x.fill(); }
  },
  'f-city'(x) {
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#8aa6b6'); g.addColorStop(0.7, '#d8cbb0'); g.addColorStop(1, '#55624f');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) {
      const bx = 60 + i * 100, bh = 160 + ((i * 53) % 180), by = 470 - bh;
      x.fillStyle = '#e8e6df'; x.fillRect(bx, by, 70, bh);
      x.fillStyle = '#6f9a62'; for (let k = 0; k < bh / 40; k++) x.fillRect(bx - 4, by + 18 + k * 40, 78, 6);
      x.fillStyle = 'rgba(70,100,130,0.35)'; for (let k = 0; k < bh / 26; k++) x.fillRect(bx + 10, by + 10 + k * 26, 50, 12);
    }
    x.fillStyle = '#4f6b47'; x.fillRect(0, 470, W, 130);
    x.fillStyle = '#2b3b55'; for (let i = 0; i < 6; i++) x.fillRect(80 + i * 140, 520, 110, 14);
  },
  'f-team'(x) {
    bg(x, '#2a3033', '#0b0c0d');
    x.fillStyle = 'rgba(180,215,225,0.1)'; x.beginPath(); x.ellipse(W / 2, 400, 330, 70, 0, 0, Math.PI * 2); x.fill();
    const colors = ['#d9b98a', '#9fbcc9', '#c79a8b', '#a8c49a', '#cfa76d', '#8fa6c4'];
    for (let i = 0; i < 6; i++) { const a = Math.PI + (i / 5) * Math.PI; person(x, W / 2 + Math.cos(a) * 300, 400 + Math.sin(a) * 60 + 10, 1.4, colors[i]); }
    // shared hologram: a globe
    x.strokeStyle = 'rgba(160,215,225,0.6)'; x.lineWidth = 2;
    x.beginPath(); x.arc(W / 2, 260, 90, 0, Math.PI * 2); x.stroke();
    x.beginPath(); x.ellipse(W / 2, 260, 40, 90, 0, 0, Math.PI * 2); x.stroke();
    x.beginPath(); x.ellipse(W / 2, 260, 90, 30, 0, 0, Math.PI * 2); x.stroke();
    glow(x, W / 2, 260, 150, 'rgba(160,215,225,0.15)');
  },
  'f-interface'(x) {
    bg(x, '#1f2427', '#070809');
    // a hand reaching into a soft light interface (no screen)
    for (let i = 0; i < 6; i++) { x.strokeStyle = `rgba(180,220,230,${0.5 - i * 0.07})`; x.lineWidth = 2; x.beginPath(); x.arc(W * 0.6, H * 0.45, 40 + i * 34, -2.2, 0.9); x.stroke(); }
    x.fillStyle = '#b48d6e';
    rr(x, 150, 330, 330, 70, 34); x.fill();
    for (let i = 0; i < 4; i++) { rr(x, 450, 300 + i * 22, 90 - i * 8, 18, 9); x.fill(); }
    glow(x, W * 0.6, H * 0.45, 120, 'rgba(180,220,230,0.35)');
  },
  'f-space'(x) {
    x.fillStyle = '#05060a'; x.fillRect(0, 0, W, H);
    const r = rng(23);
    for (let i = 0; i < 200; i++) { x.fillStyle = `rgba(255,255,255,${r() * 0.7})`; x.fillRect(r() * W, r() * H * 0.6, 1.5, 1.5); }
    // planet horizon + habitat domes
    x.fillStyle = '#7a4a32'; x.beginPath(); x.ellipse(W / 2, H + 380, W, 520, 0, 0, Math.PI * 2); x.fill();
    for (const [dx, dr] of [[380, 70], [520, 50], [610, 36]]) { x.fillStyle = 'rgba(220,235,240,0.35)'; x.beginPath(); x.arc(dx, 470, dr, Math.PI, 0); x.fill(); x.strokeStyle = 'rgba(240,245,250,0.6)'; x.stroke(); }
    glow(x, 760, 120, 60, 'rgba(160,190,255,0.5)');
  },
  'f-blank'(x) {
    bg(x, '#26221c', '#060505');
    // an empty page: the future is not written yet
    x.fillStyle = 'rgba(236,228,210,0.85)'; x.save(); x.translate(W / 2, H / 2); x.rotate(-0.04);
    x.fillRect(-150, -200, 300, 400); x.strokeStyle = 'rgba(80,70,55,0.25)'; x.lineWidth = 1;
    for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(-120, -160 + i * 30); x.lineTo(120, -160 + i * 30); x.stroke(); }
    x.restore();
    glow(x, W / 2, H / 2, 300, 'rgba(240,215,160,0.12)');
  },
};

const cache = new Map();

/** Returns a canvas for a plate (cached). */
export function plateCanvas(plateId, plate) {
  if (cache.has(plateId)) return cache.get(plateId);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  (ART[plate.art] || ART.awaken)(x, plate);
  try { grain(x, plate.art.startsWith('f-') ? 8 : 16, plateId.length * 13); } catch { /* tainted / headless */ }
  cache.set(plateId, c);
  return c;
}
