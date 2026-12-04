import * as THREE from 'three';
import { el, icon } from '../ui/dom.js';
import { t } from '../i18n/index.js';
import { Ease } from '../core/Tween.js';

const LOGICAL_W0 = 800, LOGICAL_H0 = 600; // Horizon XP (4:3); an OS may override with `logicalSize`

/**
 * Computer mode: the camera glides to the monitor, aligns with the glass, and
 * the HTML desktop is positioned exactly over the projected screen rectangle
 * (desktop) or shown in a full-screen CRT frame (small / portrait screens).
 */
export class ComputerMode {
  constructor({ root, camera, renderer, tweener, os, ws, settings, bus }) {
    this.camera = camera; this.renderer = renderer; this.tweener = tweener; this.os = os; this.ws = ws; this.settings = settings; this.bus = bus;
    this.active = false;
    this.screen = el('div', { class: 'crt-screen' }, os.root, el('div', { class: 'crt-fx', 'aria-hidden': 'true' }));
    this.exitBtn = el('button', { class: 'menu-btn small crt-exit', type: 'button', onclick: () => bus.emit('pc:request-exit') }, icon('back'), el('span', {}, t('pc.exit')));
    this.powerBtn = el('button', { class: 'menu-btn small crt-power', type: 'button', onclick: () => bus.emit('pc:toggle-power') }, icon('power'), el('span', { class: 'lbl' }, t('pc.power')));
    this.el = el('div', { class: 'computer-overlay', hidden: true, role: 'application', 'aria-label': t('obj.computer') },
      this.screen, el('div', { class: 'crt-actions' }, this.powerBtn, this.exitBtn));
    root.append(this.el);
    this._onResize = () => this.active && this.layout();
    window.addEventListener('resize', this._onResize);
    bus.on('pc:phase', ({ phase, id }) => { if (id && id !== this.os.id) return; this.powerBtn.querySelector('.lbl').textContent = phase === 'off' ? t('pc.power') : t('pc.powerOff'); });
  }

  get compact() {
    return window.innerWidth < 760 || window.innerHeight < 460 || window.innerWidth / window.innerHeight < 0.9;
  }

  /** Camera pose that frames the CRT glass. */
  focusPose() {
    const a = this.ws.screenAnchor;
    a.updateMatrixWorld(true);
    const centre = new THREE.Vector3().setFromMatrixPosition(a.matrixWorld);
    const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(a.getWorldQuaternion(new THREE.Quaternion())).normalize();
    const { w, h } = a.userData.size;
    const fov = THREE.MathUtils.degToRad(this.camera.fov);
    const aspect = this.camera.aspect;
    const fill = 0.72;
    const dH = (h / 2) / Math.tan(fov / 2) / fill;
    const dW = (w / 2) / (Math.tan(fov / 2) * aspect) / 0.86;
    const d = Math.max(dH, dW, 0.32);
    const pos = centre.clone().addScaledVector(normal, d);
    pos.y += 0.012; // look very slightly down at the glass, like a seated user
    const m = new THREE.Matrix4().lookAt(pos, centre, new THREE.Vector3(0, 1, 0));
    const quat = new THREE.Quaternion().setFromRotationMatrix(m);
    return { pos, quat, centre };
  }

  async enter({ reducedMotion = false, mode = '3d' } = {}) {
    if (this.active) return;
    this.active = true;
    this.mode = mode;
    if (mode === '3d') {
      this.saved = { pos: this.camera.position.clone(), quat: this.camera.quaternion.clone() };
      const { pos, quat } = this.focusPose();
      const from = { pos: this.camera.position.clone(), quat: this.camera.quaternion.clone() };
      if (reducedMotion) { this.camera.position.copy(pos); this.camera.quaternion.copy(quat); }
      else {
        // two-stage approach: approach + settle (follows the reference sequence)
        await this.tweener.add({
          duration: 1.5, ease: Ease.inOutCubic,
          onUpdate: (k) => { this.camera.position.lerpVectors(from.pos, pos, k); this.camera.quaternion.slerpQuaternions(from.quat, quat, Math.min(1, k * 1.25)); },
        });
      }
    }
    this.el.hidden = false;
    this.el.classList.toggle('in-2d', mode === '2d');
    this.layout();
    requestAnimationFrame(() => this.el.classList.add('in'));
    this.bus.emit('pc:entered');
    setTimeout(() => (this.os.root.querySelector('.os-login input, .os-window.active input, .os-icon') || this.exitBtn).focus(), 60);
  }

  async exit({ reducedMotion = false } = {}) {
    if (!this.active) return;
    this.el.classList.remove('in');
    this.el.hidden = true;
    if (this.mode === '3d' && this.saved) {
      const from = { pos: this.camera.position.clone(), quat: this.camera.quaternion.clone() };
      const to = this.saved;
      if (reducedMotion) { this.camera.position.copy(to.pos); this.camera.quaternion.copy(to.quat); }
      else await this.tweener.add({ duration: 0.9, ease: Ease.inOutQuad, onUpdate: (k) => { this.camera.position.lerpVectors(from.pos, to.pos, k); this.camera.quaternion.slerpQuaternions(from.quat, to.quat, k); } });
    }
    this.active = false;
    this.bus.emit('pc:exited');
  }

  /** Position the HTML desktop over the projected CRT glass. */
  layout() {
    const compact = this.mode === '2d' || this.compact;
    this.el.classList.toggle('compact', compact);
    this.os.setCompact(compact && (window.innerWidth < 760 || window.innerWidth / window.innerHeight < 0.9));
    const s = this.os.root.style;
    const LOGICAL_W = this.os.logicalSize?.w || LOGICAL_W0, LOGICAL_H = this.os.logicalSize?.h || LOGICAL_H0;
    if (compact) {
      // full-screen CRT frame with a fluid desktop
      Object.assign(this.screen.style, { left: '', top: '', width: '', height: '', transform: '' });
      const box = { width: this.screen.clientWidth, height: this.screen.clientHeight };
      const useFluid = this.os.compact;
      if (useFluid) { s.width = '100%'; s.height = '100%'; s.transform = ''; }
      else {
        const scale = Math.min(box.width / LOGICAL_W, box.height / LOGICAL_H);
        s.width = LOGICAL_W + 'px'; s.height = LOGICAL_H + 'px'; s.transform = `scale(${scale})`;
        s.left = (box.width - LOGICAL_W * scale) / 2 + 'px'; s.top = (box.height - LOGICAL_H * scale) / 2 + 'px';
      }
      return;
    }
    const a = this.ws.screenAnchor;
    const { w, h } = a.userData.size;
    const pts = [[-w / 2, h / 2], [w / 2, h / 2], [w / 2, -h / 2], [-w / 2, -h / 2]].map(([x, y]) => new THREE.Vector3(x, y, 0).applyMatrix4(a.matrixWorld).project(this.camera));
    const W = window.innerWidth, H = window.innerHeight;
    const xs = pts.map((p) => (p.x * 0.5 + 0.5) * W), ys = pts.map((p) => (-p.y * 0.5 + 0.5) * H);
    const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
    Object.assign(this.screen.style, { left: left + 'px', top: top + 'px', width: right - left + 'px', height: bottom - top + 'px' });
    const scale = Math.min((right - left) / LOGICAL_W, (bottom - top) / LOGICAL_H);
    s.width = LOGICAL_W + 'px'; s.height = LOGICAL_H + 'px'; s.transform = `scale(${scale})`; s.left = '0px'; s.top = '0px';
  }

  dispose() { window.removeEventListener('resize', this._onResize); }
}
