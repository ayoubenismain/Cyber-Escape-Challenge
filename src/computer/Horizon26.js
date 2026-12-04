import * as THREE from 'three';
import { VirtualOS } from './OS.js';
import { APPS } from './apps.js';
import { APPS_26, terminal26Commands } from './apps26.js';
import { el } from '../ui/dom.js';
import { t } from '../i18n/index.js';

Object.assign(APPS, APPS_26);

/**
 * "Horizon 26" — fictional 2026 desktop (original design; not a copy of any
 * commercial OS). Reuses the VirtualOS window manager, file system and apps;
 * adds a modern look (os.css `.os.h26`), no BIOS / login, a network status
 * and the Mnémo AI application. `network` is a simulated game state.
 */
export class Horizon26OS extends VirtualOS {
  constructor(opts) {
    super(opts);
    this.logicalSize = { w: 1024, h: 576 }; // 16:9 flat panel
    this.root.classList.add('h26');
    this.isOnline = opts.isOnline || (() => false);
    this.ai = opts.ai;
    this.terminalCommands = terminal26Commands(this);
    // brand
    const name = this.logo.querySelector('.os-logo-name');
    name.replaceChildren(el('b', {}, 'Horizon'), el('span', { class: 'h26-num' }, '26'));
    this.logo.querySelector('.os-logo-foot').textContent = '© Horizon Systems (fictif) — 2026';
    this.startBtn.querySelector('i').textContent = '';
    this.startBtn.setAttribute('aria-label', t('os.start'));
    this.welcome.firstChild.textContent = t('os.welcome26');
    // tray: network indicator + banner
    this.netIco = this.desktop.querySelector('.tray-ico');
    this.netBanner = el('div', { class: 'h26-banner', role: 'status' });
    this.desktop.append(this.netBanner);
    this.refreshNetwork();
  }

  refreshNetwork() {
    const on = this.isOnline();
    this.netIco.textContent = on ? '◉' : '⊘';
    this.netIco.title = on ? t('net.connected') : t('net.disconnected');
    this.netIco.classList.toggle('off', !on);
    this.netBanner.textContent = on ? '' : t('net.banner');
    this.netBanner.hidden = on;
    this.version++;
  }

  powerOn() {
    if (this.phase !== 'off') return;
    this.bootStart = performance.now();
    this.state.patchComputer(this.id, { powered: true });
    if (this.settings.get('instantBoot')) return this._afterBoot();
    this.setPhase('logo');
    this.sound('hdd');
    this._bootTimer = setTimeout(() => this._afterBoot(), 1700);
  }

  setPhase(p) {
    this.phase = p; this.root.dataset.phase = p; this.version++;
    this.bus.emit('pc:phase', { phase: p, id: this.id });
  }
}

/** Flat-panel mirror of the Horizon 26 desktop on the 3D monitor (no CRT effects). */
export class ScreenTexture26 {
  constructor(ws, os) {
    this.ws = ws; this.os = os;
    this.canvas = document.createElement('canvas');
    this.canvas.width = 640; this.canvas.height = 360;
    this.ctx = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.lastVersion = -1; this.timer = 0;
    this.applyOff();
  }

  applyOff() {
    const m = this.ws.screenMat;
    m.map = null; m.color.set(0x060708); m.emissiveMap = null; m.emissiveIntensity = 0; m.roughness = 0.12; m.metalness = 0.1;
    m.needsUpdate = true;
    this.ws.ledMat?.color.set(0x202428);
    this.ws.monLed?.material.color.set(0x402010);
  }

  applyOn() {
    const m = this.ws.screenMat;
    m.map = null; m.color.set(0x050505); m.emissiveMap = this.tex; m.emissive.set(0xffffff); m.emissiveIntensity = 1.0;
    m.needsUpdate = true;
    this.ws.ledMat?.color.set(0xe8f4ff);
    this.ws.monLed?.material.color.set(0x7fe0ff);
  }

  update(dt, force = false) {
    const os = this.os;
    if (os.phase === 'off') return;
    this.timer += dt;
    if (!force && os.version === this.lastVersion && this.timer < 1) return;
    this.timer = 0; this.lastVersion = os.version;
    this._draw(os.snapshot(), os.isOnline());
    this.tex.needsUpdate = true;
  }

  _draw(s, online) {
    const x = this.ctx, W = 640, H = 360;
    if (s.phase === 'logo' || s.phase === 'welcome' || s.phase === 'post') {
      x.fillStyle = '#0c0f13'; x.fillRect(0, 0, W, H);
      x.fillStyle = '#e8eef3'; x.font = '600 34px Inter, "Segoe UI", Arial, sans-serif'; x.textAlign = 'center';
      x.fillText('Horizon 26', W / 2, H / 2 + 8);
      x.fillStyle = '#8fd8e6'; x.fillRect(W / 2 - 30 + Math.sin(performance.now() / 300) * 24, H / 2 + 34, 60, 3);
      x.textAlign = 'left';
      return;
    }
    if (s.phase !== 'desktop') { x.fillStyle = '#000'; x.fillRect(0, 0, W, H); return; }
    const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#1b2530'); g.addColorStop(0.55, '#24384a'); g.addColorStop(1, '#3a3550');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    // soft abstract wallpaper
    x.fillStyle = 'rgba(143,216,230,0.08)'; x.beginPath(); x.arc(W * 0.75, H * 0.35, 150, 0, Math.PI * 2); x.fill();
    for (let i = 0; i < 8; i++) { x.fillStyle = 'rgba(255,255,255,0.18)'; x.beginPath(); x.roundRect ? x.roundRect(16, 16 + i * 36, 24, 24, 6) : x.rect(16, 16 + i * 36, 24, 24); x.fill(); }
    const sx = W / 1024, sy = H / 576;
    for (const w of s.windows) {
      const r = w.max ? [0, 0, W, H - 26] : [w.x * sx, w.y * sy, w.w * sx, w.h * sy];
      x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(r[0] + 3, r[1] + 5, r[2], r[3]);
      x.fillStyle = '#f3f5f7'; x.fillRect(...r);
      x.fillStyle = w.active ? '#e6ebef' : '#eef1f4'; x.fillRect(r[0], r[1], r[2], 14);
      x.fillStyle = '#25303a'; x.font = '9px Inter, Arial, sans-serif'; x.fillText(w.title.slice(0, 44), r[0] + 6, r[1] + 10);
      x.fillStyle = 'rgba(30,40,50,0.15)'; for (let i = 0; i < 5; i++) x.fillRect(r[0] + 10, r[1] + 26 + i * 14, r[2] * (0.4 + ((i * 29) % 40) / 100), 5);
    }
    // centred dock-like taskbar
    x.fillStyle = 'rgba(18,22,28,0.75)'; x.fillRect(W / 2 - 140, H - 24, 280, 20);
    for (let i = 0; i < 7; i++) { x.fillStyle = i === 1 ? '#8fd8e6' : 'rgba(255,255,255,0.55)'; x.fillRect(W / 2 - 120 + i * 36, H - 19, 12, 10); }
    x.fillStyle = online ? '#8fd6a8' : '#e08a7a'; x.beginPath(); x.arc(W - 60, H - 14, 4, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#e8eef3'; x.font = '11px Inter, Arial, sans-serif'; x.fillText(s.clock || '', W - 48, H - 10);
  }
}
