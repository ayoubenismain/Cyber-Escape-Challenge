import { el, icon } from './dom.js';
import { t } from '../i18n/index.js';

/**
 * Mobile controls: floating left joystick, right-side drag-to-look,
 * tap-to-interact, contextual interact button, flashlight + pause buttons.
 * Uses Pointer Events — no pointer lock, no hover required.
 */
export class TouchControls {
  constructor({ root, bus, controller, onTap }) {
    this.bus = bus; this.controller = controller; this.onTap = onTap;
    this.stick = el('div', { class: 'stick' }, el('div', { class: 'stick-knob' }));
    this.knob = this.stick.firstChild;
    this.zone = el('div', { class: 'touch-zone' }, this.stick);
    this.useBtn = el('button', { class: 'touch-btn use', type: 'button', 'aria-label': t('act.use'), hidden: true, onclick: () => bus.emit('input:interact') }, icon('hand'), el('span', { class: 'use-label' }));
    this.lightBtn = el('button', { class: 'touch-btn light', type: 'button', 'aria-label': t('hud.flashlight'), onclick: () => bus.emit('input:flashlight') }, icon('flashlight'));
    this.el = el('div', { class: 'touch-controls', hidden: true }, this.zone, el('div', { class: 'touch-buttons' }, this.useBtn, this.lightBtn));
    root.append(this.el);
    this.stickId = null; this.lookId = null; this.last = null; this.tapStart = null;
    this._bind();
    bus.on('hud:prompt', (p) => {
      this.useBtn.hidden = !p;
      if (p) { this.useBtn.querySelector('.use-label').textContent = p.action; this.useBtn.classList.toggle('locked', !!p.locked); }
    });
  }

  _bind() {
    const z = this.zone;
    const R = 52;
    z.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      z.setPointerCapture?.(e.pointerId);
      const half = window.innerWidth * 0.42;
      if (e.clientX < half && this.stickId === null) {
        this.stickId = e.pointerId;
        this.origin = { x: e.clientX, y: e.clientY };
        this.stick.style.left = `${e.clientX}px`; this.stick.style.top = `${e.clientY}px`;
        this.stick.classList.add('active');
      } else if (this.lookId === null) {
        this.lookId = e.pointerId;
        this.last = { x: e.clientX, y: e.clientY };
        this.tapStart = { x: e.clientX, y: e.clientY, t: performance.now() };
      }
    });
    z.addEventListener('pointermove', (e) => {
      if (e.pointerId === this.stickId) {
        let dx = e.clientX - this.origin.x, dy = e.clientY - this.origin.y;
        const d = Math.hypot(dx, dy);
        if (d > R) { dx *= R / d; dy *= R / d; }
        this.knob.style.transform = `translate(${dx}px, ${dy}px)`;
        const dead = 0.12;
        const nx = dx / R, ny = -dy / R;
        this.controller.touchMove.x = Math.abs(nx) < dead ? 0 : nx;
        this.controller.touchMove.y = Math.abs(ny) < dead ? 0 : ny;
      } else if (e.pointerId === this.lookId) {
        this.controller.touchLook.dx += e.clientX - this.last.x;
        this.controller.touchLook.dy += e.clientY - this.last.y;
        this.last = { x: e.clientX, y: e.clientY };
      }
    });
    const end = (e) => {
      if (e.pointerId === this.stickId) {
        this.stickId = null; this.stick.classList.remove('active');
        this.knob.style.transform = ''; this.controller.touchMove.x = 0; this.controller.touchMove.y = 0;
      } else if (e.pointerId === this.lookId) {
        this.lookId = null;
        const s = this.tapStart;
        if (s && performance.now() - s.t < 260 && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 12) this.onTap?.(e.clientX, e.clientY);
        this.tapStart = null;
      }
    };
    z.addEventListener('pointerup', end);
    z.addEventListener('pointercancel', end);
  }

  show() { this.el.hidden = false; }
  hide() {
    this.el.hidden = true;
    this.controller.touchMove.x = 0; this.controller.touchMove.y = 0;
    this.stickId = null; this.lookId = null;
  }
  setFlashlight(on) { this.lightBtn.classList.toggle('on', on); this.lightBtn.setAttribute('aria-pressed', String(on)); }
}
