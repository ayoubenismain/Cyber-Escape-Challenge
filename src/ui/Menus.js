import { el, icon, trapFocus } from './dom.js';
import { t, setLanguage, getLanguage } from '../i18n/index.js';

/** Loading screen shown while procedural textures and the world are generated. */
export class LoadingScreen {
  constructor(root) {
    this.bar = el('div', { class: 'loading-bar-fill' });
    this.label = el('div', { class: 'loading-label' }, t('loading.title'));
    this.el = el('div', { class: 'loading', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0' },
      el('div', { class: 'loading-inner' }, icon('hourglass'), this.label, el('div', { class: 'loading-bar' }, this.bar)));
    root.append(this.el);
  }
  progress(p, text) {
    this.bar.style.width = `${Math.round(p * 100)}%`;
    this.el.setAttribute('aria-valuenow', String(Math.round(p * 100)));
    if (text) this.label.textContent = text;
  }
  error(msg) { this.el.classList.add('error'); this.label.textContent = msg; }
  done() { this.el.classList.add('out'); setTimeout(() => this.el.remove(), 900); }
}

/** Title screen over the live 3D entrance hall. */
export class MainMenu {
  constructor({ root, bus, hasSave }) {
    this.bus = bus;
    this.continueBtn = el('button', { class: 'menu-btn secondary', type: 'button', onclick: () => bus.emit('menu:continue') }, icon('resume'), el('span', {}, t('menu.continue')));
    this.startBtn = el('button', { class: 'menu-btn primary', type: 'button', onclick: () => bus.emit('menu:start') }, icon('hourglass'), el('span', {}, t('menu.start')));
    this.el = el('div', { class: 'main-menu', role: 'dialog', 'aria-label': t('menu.title') },
      el('header', { class: 'menu-title' },
        el('div', { class: 'menu-kicker' }, t('menu.kicker')),
        el('h1', {}, t('menu.title')),
        el('div', { class: 'menu-sub' }, t('menu.subtitle'))),
      el('nav', { class: 'menu-actions' },
        this.startBtn,
        hasSave ? this.continueBtn : null,
        el('div', { class: 'menu-links' },
          el('button', { class: 'menu-link', type: 'button', onclick: () => bus.emit('ui:settings') }, icon('gear'), el('span', {}, t('menu.settings'))),
          el('button', { class: 'menu-link', type: 'button', onclick: () => bus.emit('ui:mode2d') }, icon('map'), el('span', {}, t('menu.mode2d'))))),
      el('footer', { class: 'menu-foot' }, t('menu.footer')));
    root.append(this.el);
  }
  show() { this.el.hidden = false; this.el.classList.remove('out'); setTimeout(() => this.startBtn.focus(), 50); }
  hide({ animate = true } = {}) {
    if (!animate) { this.el.hidden = true; return Promise.resolve(); }
    this.el.classList.add('out');
    return new Promise((r) => setTimeout(() => { this.el.hidden = true; r(); }, 1100));
  }
}

/** Generic modal panel (pause, settings, journal, completion). */
export class Panel {
  constructor(root, { cls = '', title, onClose }) {
    this.onClose = onClose;
    this.titleEl = el('h2', { id: 'p-' + Math.random().toString(36).slice(2) }, title || '');
    this.body = el('div', { class: 'panel-body' });
    this.closeBtn = el('button', { class: 'icon-btn panel-close', type: 'button', 'aria-label': t('ui.close'), onclick: () => this.close() }, icon('close'));
    this.box = el('div', { class: 'panel-box' }, el('div', { class: 'panel-head' }, this.titleEl, this.closeBtn), this.body);
    this.el = el('div', { class: `panel ${cls}`, role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': this.titleEl.id, hidden: true },
      el('div', { class: 'panel-backdrop', onclick: () => this.close() }), this.box);
    this.el.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); this.close(); } });
    root.append(this.el);
  }
  open() {
    this._prevFocus = document.activeElement;
    this.el.hidden = false;
    requestAnimationFrame(() => this.el.classList.add('in'));
    this._release = trapFocus(this.el);
    setTimeout(() => (this.body.querySelector('button, input, select, [tabindex]') || this.closeBtn).focus(), 30);
  }
  close() {
    if (this.el.hidden) return;
    this.el.classList.remove('in');
    this.el.hidden = true;
    this._release?.();
    this._prevFocus?.focus?.();
    this.onClose?.();
  }
  get isOpen() { return !this.el.hidden; }
}

export class PauseMenu extends Panel {
  constructor(root, bus, { canReturn }) {
    super(root, { cls: 'pause', title: t('pause.title'), onClose: () => bus.emit('pause:closed') });
    const b = (label, ic, evt) => el('button', { class: 'menu-btn', type: 'button', onclick: () => bus.emit(evt) }, icon(ic), el('span', {}, label));
    this.body.append(
      b(t('pause.resume'), 'resume', 'pause:resume'),
      b(t('pause.settings'), 'gear', 'ui:settings'),
      b(t('pause.journal'), 'journal', 'ui:journal'),
      b(t('hint.ask'), 'hint', 'ui:hint'),
      b(t('pause.mode2d'), 'map', 'ui:mode2d'),
      b(t('pause.restart'), 'flip', 'pause:restart'),
      canReturn ? b(t('pause.museum'), 'back', 'pause:museum') : null,
      b(t('pause.quit'), 'door', 'pause:quit'),
    );
  }
}

export class SettingsPanel extends Panel {
  constructor(root, { settings, bus }) {
    super(root, { cls: 'settings', title: t('settings.title') });
    this.settings = settings; this.bus = bus;
    this.render();
  }
  render() {
    const s = this.settings;
    const row = (label, control, help) => el('label', { class: 'set-row' }, el('span', { class: 'set-label' }, label, help ? el('small', {}, help) : null), control);
    const toggle = (key) => {
      const i = el('input', { type: 'checkbox', class: 'toggle' });
      i.checked = !!s.get(key);
      i.addEventListener('change', () => s.set(key, i.checked));
      return i;
    };
    const select = (key, options, onChange) => {
      const sel = el('select', {}, ...options.map(([v, l]) => el('option', { value: v }, l)));
      sel.value = s.get(key);
      sel.addEventListener('change', () => { s.set(key, sel.value); onChange?.(sel.value); });
      return sel;
    };
    const range = (val, min, max, step, onInput, fmt = (v) => `${Math.round(v * 100)}%`) => {
      const out = el('output', {}, fmt(val));
      const r = el('input', { type: 'range', min, max, step, value: val });
      r.addEventListener('input', () => { onInput(+r.value); out.textContent = fmt(+r.value); });
      return el('span', { class: 'range-wrap' }, r, out);
    };
    const v = s.get('volume');
    const section = (title, ...rows) => el('fieldset', {}, el('legend', {}, title), ...rows);
    this.body.replaceChildren(
      section(t('settings.general'),
        row(t('settings.language'), select('language', [['fr', 'Français'], ['en', 'English']], (l) => { setLanguage(l); this.bus.emit('ui:language', l); })),
        row(t('settings.textSize'), select('textSize', [['normal', t('settings.normal')], ['large', t('settings.large')]])),
        row(t('settings.subtitles'), toggle('subtitles')),
        row(t('settings.narrationVoice'), toggle('narrationVoice')),
        row(t('settings.instantBoot'), toggle('instantBoot'))),
      section(t('settings.controls'),
        row(t('settings.sensitivity'), range(s.get('sensitivity'), 0.2, 3, 0.05, (x) => s.set('sensitivity', x), (x) => x.toFixed(2) + '×')),
        row(t('settings.invertY'), toggle('invertY')),
        row(t('settings.fov'), range(s.get('fov'), 50, 85, 1, (x) => s.set('fov', x), (x) => `${x}°`))),
      section(t('settings.comfort'),
        row(t('settings.reducedMotion'), toggle('reducedMotion'), t('settings.reducedMotionHelp')),
        row(t('settings.headBob'), toggle('headBob')),
        row(t('settings.cameraEffects'), toggle('cameraEffects')),
        row(t('settings.showHands'), toggle('showHands'))),
      section(t('settings.graphics'),
        row(t('settings.quality'), select('quality', [['auto', t('settings.auto')], ['low', t('settings.low')], ['high', t('settings.high')]]), t('settings.qualityHelp')),
        row(t('settings.showFps'), toggle('showFps'))),
      section(t('settings.audio'),
        ...['master', 'environment', 'interaction', 'narration'].map((k) => row(t('settings.vol.' + k), range(v[k], 0, 1, 0.05, (x) => s.setVolume(k, x))))),
    );
  }
}

export class CompletionPanel extends Panel {
  constructor(root, bus, { canReturn }) {
    super(root, { cls: 'completion', title: t('complete.title') });
    this.body.append(
      el('p', { class: 'lead' }, t('complete.lead')),
      el('p', { class: 'muted' }, t('complete.note')),
      el('div', { class: 'row' },
        el('button', { class: 'menu-btn primary', type: 'button', onclick: () => this.close() }, icon('resume'), el('span', {}, t('complete.continue'))),
        canReturn ? el('button', { class: 'menu-btn', type: 'button', onclick: () => bus.emit('pause:museum') }, icon('back'), el('span', {}, t('pause.museum'))) : null),
    );
  }
}

export { getLanguage };
