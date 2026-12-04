import * as THREE from 'three';
import { mulberry32 } from '../assets/textures.js';

/**
 * Paints the CRT glass in 3D from the virtual OS state (cheap canvas mirror,
 * refreshed only when the OS changes). Off = dusty dark glass.
 */
export class ScreenTexture {
  constructor(ws, os) {
    this.ws = ws; this.os = os;
    this.canvas = document.createElement('canvas');
    this.canvas.width = 512; this.canvas.height = 384;
    this.ctx = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.dust = this._dustTexture();
    this.lastVersion = -1;
    this.timer = 0;
    this.applyOff();
  }

  _dustTexture() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 192;
    const x = c.getContext('2d');
    x.fillStyle = '#1b1d1b'; x.fillRect(0, 0, 256, 192);
    const rng = mulberry32(12);
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(190,180,160,${rng() * 0.12})`; x.fillRect(rng() * 256, rng() * 192, 1 + rng() * 2, 1 + rng() * 2); }
    x.strokeStyle = 'rgba(200,195,180,0.08)';
    for (let i = 0; i < 30; i++) { x.beginPath(); const a = rng() * 256, b = rng() * 192; x.moveTo(a, b); x.lineTo(a + (rng() - 0.5) * 60, b + (rng() - 0.5) * 20); x.stroke(); }
    const g = x.createRadialGradient(128, 96, 20, 128, 96, 150); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.5)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 192);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  applyOff() {
    const m = this.ws.screenMat;
    m.map = this.dust; m.color.set(0xffffff); m.emissiveMap = null; m.emissiveIntensity = 0; m.roughness = 0.25;
    m.needsUpdate = true;
    this.ws.monLed.material.color.set(0x3a2a10);
    this.ws.ledMat.color.set(0x1a2a14);
  }

  applyOn() {
    const m = this.ws.screenMat;
    m.map = null; m.color.set(0x050505); m.emissiveMap = this.tex; m.emissive.set(0xffffff); m.emissiveIntensity = 1.15;
    m.needsUpdate = true;
    this.ws.monLed.material.color.set(0x5fd35f);
    this.ws.ledMat.color.set(0x55ff55);
  }

  update(dt, force = false) {
    const os = this.os;
    if (os.phase === 'off') return;
    this.timer += dt;
    // HDD activity LED flicker during boot
    this.ws.hddMat.color.set((os.phase === 'post' || os.phase === 'logo') && Math.random() < 0.4 ? 0xffa030 : 0x2a1a0a);
    if (!force && os.version === this.lastVersion && this.timer < 1) return;
    this.timer = 0; this.lastVersion = os.version;
    this._draw(os.snapshot());
    this.tex.needsUpdate = true;
  }

  _draw(s) {
    const x = this.ctx, W = 512, H = 384;
    x.save();
    if (s.phase === 'post') {
      x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
      x.fillStyle = '#bbb'; x.font = '13px "VT323", monospace';
      s.postLines.forEach((l, i) => x.fillText(l, 14, 22 + i * 15));
    } else if (s.phase === 'logo' || s.phase === 'welcome') {
      x.fillStyle = s.phase === 'logo' ? '#000' : '#5a7ec4'; x.fillRect(0, 0, W, H);
      x.fillStyle = '#fff'; x.font = 'bold 34px Tahoma, Verdana, sans-serif'; x.textAlign = 'center';
      x.fillText(s.phase === 'logo' ? 'Horizon XP' : 'Bienvenue', W / 2, H / 2);
      if (s.phase === 'logo') { x.fillStyle = '#3d6ad6'; x.fillRect(W / 2 - 40 + ((performance.now() / 8) % 80) - 10, H / 2 + 50, 24, 8); }
    } else if (s.phase === 'login') {
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5a7ec4'); g.addColorStop(1, '#3c5ea8');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.fillStyle = '#1f3c86'; x.fillRect(0, 0, W, 40); x.fillRect(0, H - 40, W, 40);
      x.fillStyle = '#e8a64a'; x.fillRect(W / 2 + 30, H / 2 - 22, 40, 40);
      x.fillStyle = '#fff'; x.font = '18px Tahoma, sans-serif'; x.fillText('archiviste', W / 2 + 80, H / 2);
    } else if (s.phase === 'desktop') {
      const g = x.createLinearGradient(0, 0, 0, H * 0.7); g.addColorStop(0, '#3b6fc0'); g.addColorStop(1, '#a9c6e8');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.fillStyle = '#4d8a3a'; x.beginPath(); x.moveTo(0, H * 0.72); x.quadraticCurveTo(W * 0.4, H * 0.5, W, H * 0.68); x.lineTo(W, H); x.lineTo(0, H); x.fill();
      for (let i = 0; i < 7; i++) { x.fillStyle = '#e8d070'; x.fillRect(14, 14 + i * 40, 22, 20); }
      const sx = W / 800, sy = (H - 22) / 570;
      for (const w of s.windows) {
        const r = w.max ? [0, 0, W, H - 22] : [w.x * sx, w.y * sy, w.w * sx, w.h * sy];
        x.fillStyle = '#ece9d8'; x.fillRect(...r);
        x.fillStyle = w.active ? '#245edb' : '#7a96df'; x.fillRect(r[0], r[1], r[2], 12);
        x.fillStyle = '#fff'; x.font = '9px Tahoma, sans-serif'; x.textAlign = 'left'; x.fillText(w.title.slice(0, 40), r[0] + 4, r[1] + 9);
      }
      x.fillStyle = '#245edb'; x.fillRect(0, H - 22, W, 22);
      x.fillStyle = '#3c9a3c'; x.fillRect(0, H - 22, 70, 22);
      x.fillStyle = '#fff'; x.font = 'italic bold 12px Tahoma, sans-serif'; x.fillText('démarrer', 10, H - 7);
      x.fillStyle = '#0f8ce6'; x.fillRect(W - 60, H - 22, 60, 22);
      x.fillStyle = '#fff'; x.font = '11px Tahoma, sans-serif'; x.fillText(s.clock || '', W - 44, H - 7);
    } else {
      x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    }
    // scanlines + vignette (CRT look)
    x.globalAlpha = 0.12; x.fillStyle = '#000';
    for (let y = 0; y < H; y += 3) x.fillRect(0, y, W, 1);
    x.globalAlpha = 1;
    const v = x.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.8); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.45)');
    x.fillStyle = v; x.fillRect(0, 0, W, H);
    x.restore();
  }
}
