/**
 * Keyboard + mouse input using physical key codes (KeyboardEvent.code), so
 * WASD is automatically ZQSD on AZERTY layouts. Labels shown to the player use
 * the Keyboard Layout Map API when available.
 */
export class Input {
  constructor(target = window) {
    this.down = new Set();
    this.mouse = { dx: 0, dy: 0 };
    this.actions = new Map(); // code -> callback
    this.enabled = true;
    this.layout = null;
    this._kd = (e) => this._onKey(e, true);
    this._ku = (e) => this._onKey(e, false);
    this._mm = (e) => {
      if (document.pointerLockElement) { this.mouse.dx += e.movementX || 0; this.mouse.dy += e.movementY || 0; }
    };
    this._blur = () => this.down.clear();
    target.addEventListener('keydown', this._kd);
    target.addEventListener('keyup', this._ku);
    window.addEventListener('mousemove', this._mm);
    window.addEventListener('blur', this._blur);
    navigator.keyboard?.getLayoutMap?.().then((m) => { this.layout = m; }).catch(() => {});
  }

  static isTyping(e) {
    const el = e.target;
    return el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
  }

  _onKey(e, isDown) {
    if (Input.isTyping(e)) return;
    if (isDown) {
      if (!e.repeat) {
        const fn = this.actions.get(e.code);
        if (fn && fn(e) === true) e.preventDefault();
      }
      if (this.enabled) this.down.add(e.code);
    } else {
      this.down.delete(e.code);
    }
    if (this.enabled && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  }

  onAction(code, fn) { this.actions.set(code, fn); }

  isDown(...codes) { return codes.some((c) => this.down.has(c)); }

  consumeMouse() {
    const m = { dx: this.mouse.dx, dy: this.mouse.dy };
    this.mouse.dx = 0; this.mouse.dy = 0;
    return m;
  }

  keyLabel(code) {
    const l = this.layout?.get(code);
    if (l) return l.toUpperCase();
    return ({ KeyW: 'W', KeyA: 'A', KeyS: 'S', KeyD: 'D', KeyE: 'E', KeyF: 'F', Escape: 'Échap', ShiftLeft: 'Maj' })[code] || code.replace('Key', '');
  }

  setEnabled(v) { this.enabled = v; if (!v) this.down.clear(); }

  dispose() {
    window.removeEventListener('keydown', this._kd);
    window.removeEventListener('keyup', this._ku);
    window.removeEventListener('mousemove', this._mm);
    window.removeEventListener('blur', this._blur);
  }
}
