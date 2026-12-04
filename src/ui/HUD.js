import { el, icon } from './dom.js';
import { t, tr } from '../i18n/index.js';
import { OBJECTIVES } from '../data/story.js';

/** Minimal in-game HUD: crosshair, contextual prompt, objective, journal count, toasts, subtitles. */
export class HUD {
  constructor({ root, bus, settings, input, state }) {
    this.bus = bus; this.settings = settings; this.input = input; this.state = state;
    this.el = el('div', { class: 'hud', 'aria-hidden': 'false' });
    this.cross = el('div', { class: 'crosshair' });
    this.prompt = el('div', { class: 'prompt', role: 'status', 'aria-live': 'polite' });
    this.objective = el('div', { class: 'objective' }, el('span', { class: 'objective-label' }), el('span', { class: 'objective-text' }));
    this.journalBtn = el('button', { class: 'hud-chip journal-chip', type: 'button', 'aria-label': t('hud.journal'), onclick: () => bus.emit('ui:journal') }, icon('journal'), el('span', { class: 'count' }, '0'));
    this.invBtn = el('button', { class: 'hud-chip inv-chip', type: 'button', hidden: true, onclick: () => bus.emit('ui:journal') }, icon('key'));
    this.pauseBtn = el('button', { class: 'hud-chip pause-chip', type: 'button', 'aria-label': t('pause.title'), onclick: () => bus.emit('ui:pause') }, icon('pause'));
    this.toasts = el('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' });
    this.subs = el('div', { class: 'subtitles', 'aria-live': 'polite' });
    this.fps = el('div', { class: 'fps' });
    this.hint = el('div', { class: 'controls-hint' });
    this.el.append(this.cross, this.prompt, this.objective, el('div', { class: 'hud-top-right' }, this.invBtn, this.journalBtn, this.pauseBtn), this.toasts, this.subs, this.fps, this.hint);
    root.append(this.el);
    this.hide();

    bus.on('interaction:prompt', (p) => this.setPrompt(p));
    bus.on('state:changed', ({ kind }) => { if (kind === 'clue' || kind === 'objective') this.refresh(); });
    bus.on('settings:changed', ({ key }) => { if (key === 'showFps') this.fps.hidden = !settings.get('showFps'); });
    this.fps.hidden = !settings.get('showFps');
    this._subQueue = []; this._subBusy = false;
  }

  show() { this.el.hidden = false; this.refresh(); }
  hide() { this.el.hidden = true; }
  setMode(mode) { this.el.dataset.mode = mode; } // explore | computer | inspect | cinematic

  refresh() {
    const id = this.state.get('objective');
    const o = OBJECTIVES.find((x) => x.id === id);
    this.objective.hidden = !o;
    if (o) {
      this.objective.querySelector('.objective-label').textContent = t('hud.objective');
      const txt = this.objective.querySelector('.objective-text');
      if (txt.textContent !== tr(o.text)) {
        txt.textContent = tr(o.text);
        this.objective.classList.remove('flash'); void this.objective.offsetWidth; this.objective.classList.add('flash');
      }
    }
    this.journalBtn.querySelector('.count').textContent = String(this.state.get('clues').length);
    this.journalBtn.setAttribute('aria-label', `${t('hud.journal')} (${this.state.get('clues').length})`);
    this.pauseBtn.setAttribute('aria-label', t('pause.title'));
    const inv = this.state.get('inventory') || [];
    this.invBtn.hidden = !inv.length;
    this.invBtn.setAttribute('aria-label', `${t('inv.title')} (${inv.length})`);
  }

  setPrompt(p) {
    this.cross.classList.toggle('active', !!p);
    this.cross.classList.toggle('locked', !!p?.locked);
    if (!p) { this.prompt.classList.remove('visible'); this.bus.emit('hud:prompt', null); return; }
    const key = this.settings.isTouch ? '' : this.input.keyLabel('KeyE');
    this.prompt.replaceChildren(...[
      key ? el('kbd', {}, key) : null,
      p.locked ? icon('lock') : null,
      el('span', { class: 'prompt-action' }, p.action),
      el('span', { class: 'prompt-name' }, p.name),
    ].filter(Boolean));
    this.prompt.classList.add('visible');
    this.prompt.classList.toggle('locked', !!p.locked);
    this.bus.emit('hud:prompt', p);
  }

  toast(text, { kind = 'info', duration = 3800, iconName } = {}) {
    const n = el('div', { class: `toast toast-${kind}` }, iconName ? icon(iconName) : null, el('span', {}, text));
    this.toasts.append(n);
    requestAnimationFrame(() => n.classList.add('in'));
    setTimeout(() => { n.classList.remove('in'); setTimeout(() => n.remove(), 500); }, duration);
    while (this.toasts.children.length > 3) this.toasts.firstChild.remove();
  }

  /** Queue subtitle lines: [{ speaker, text, duration }] */
  subtitle(lines, onLine) {
    for (const l of lines) this._subQueue.push(l);
    if (!this._subBusy) this._nextSub(onLine);
  }

  _nextSub(onLine) {
    const l = this._subQueue.shift();
    if (!l) { this._subBusy = false; this.subs.classList.remove('visible'); return; }
    this._subBusy = true;
    onLine?.(l);
    if (this.settings.get('subtitles')) {
      this.subs.replaceChildren(el('span', { class: 'speaker' }, l.speaker), el('span', { class: 'line' }, l.text));
      this.subs.classList.add('visible');
    }
    const dur = l.duration || Math.max(2.6, l.text.length * 0.06);
    setTimeout(() => { this.subs.classList.remove('visible'); setTimeout(() => this._nextSub(onLine), 350); }, dur * 1000);
  }

  showControlsHint(isTouch) {
    const k = (c) => this.input.keyLabel(c);
    this.hint.textContent = isTouch ? t('hint.touch') : t('hint.desktop', { move: `${k('KeyW')}${k('KeyA')}${k('KeyS')}${k('KeyD')}`, use: k('KeyE'), light: k('KeyF') });
    this.hint.classList.add('visible');
    clearTimeout(this._hintT);
    this._hintT = setTimeout(() => this.hint.classList.remove('visible'), 9000);
  }

  setFps(text) { if (!this.fps.hidden) this.fps.textContent = text; }
}
