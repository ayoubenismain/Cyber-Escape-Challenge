import { el, icon, trapFocus } from './dom.js';
import { t, tr } from '../i18n/index.js';
import { ROOMS } from '../data/story.js';
import { DOORS } from '../data/doors.js';

const KIND_ICON = { door: 'door', document: 'doc', computer: 'computer', power: 'power', drawer: 'drawer', terminal: 'terminal', cabinet: 'drawer', item: 'key' };

/**
 * Accessible 2D mode: a fully keyboard/screen-reader navigable version of the
 * mission. It drives exactly the same interactables and GameState as 3D, so
 * progress is shared and switching modes is lossless.
 */
export class Mode2D {
  constructor({ root, bus, state, interactions, doors }) {
    this.bus = bus; this.state = state; this.interactions = interactions; this.doors = doors;
    this.room = 'hall';
    this.live = el('div', { class: 'sr-only', role: 'status', 'aria-live': 'polite' });
    this.main = el('div', { class: 'm2d-main' });
    this.hintEl = el('p', { class: 'm2d-hint', hidden: true });
    this.el = el('div', { class: 'mode2d', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'm2d-title', hidden: true },
      el('header', { class: 'm2d-head' },
        el('h2', { id: 'm2d-title' }, icon('map'), el('span', {}, t('2d.title'))),
        el('div', { class: 'm2d-tools' },
          el('button', { class: 'menu-btn small', type: 'button', onclick: () => bus.emit('ui:journal') }, icon('journal'), el('span', {}, t('hud.journal'))),
          el('button', { class: 'menu-btn small', type: 'button', onclick: () => bus.emit('ui:hint') }, icon('hint'), el('span', {}, t('hint.ask'))),
          el('button', { class: 'menu-btn small', type: 'button', onclick: () => bus.emit('mode2d:exit') }, icon('back'), el('span', {}, t('2d.back3d'))))),
      this.hintEl, this.main, this.live);
    root.append(this.el);
    for (const evt of ['state:changed', 'door:opened', 'door:unlocked', 'challenge:solved']) bus.on(evt, () => { if (this.isOpen) this._queueRender(); });
  }

  get isOpen() { return !this.el.hidden; }

  /** Re-render without stealing focus from the button the user just pressed. */
  _queueRender() {
    if (this._rq) return;
    this._rq = requestAnimationFrame(() => {
      this._rq = 0;
      const focusKey = document.activeElement?.dataset?.key;
      this.render();
      if (focusKey) this.main.querySelector(`[data-key="${CSS.escape(focusKey)}"]`)?.focus();
    });
  }

  open(room) {
    this.room = room || this.state.get('room') || 'hall';
    if (this.room === 'hall' && this.state.get('entered')) this.room = 'central';
    this.el.hidden = false;
    this._release = trapFocus(this.el);
    this.render();
    setTimeout(() => this.main.querySelector('h3')?.focus(), 30);
  }

  close() { this.el.hidden = true; this._release?.(); }

  /** Visible Mnémo hint (the 3D subtitle is hidden behind this overlay). */
  showHint(line) {
    this.hintEl.replaceChildren(el('b', {}, 'Mnémo'), ' ', line);
    this.hintEl.hidden = false;
    this.announce('Mnémo : ' + line);
  }

  announce(msg) { this.live.textContent = ''; setTimeout(() => { this.live.textContent = msg; }, 30); }

  go(room) {
    this.room = room;
    this.hintEl.hidden = true;
    this.state.setRoom(room);
    this.bus.emit('mode2d:room', { room });
    this.render();
    this.announce(tr(ROOMS[room]?.name));
    setTimeout(() => this.main.querySelector('h3')?.focus(), 30);
  }

  render() {
    const r = ROOMS[this.room];
    const items = this.interactions.inRoom(this.room).filter((i) => !i.hidden2D && i.kind !== 'door');
    const exits = this._exits();
    this.main.replaceChildren(
      el('section', { class: 'm2d-room' },
        el('h3', { tabindex: '-1' }, tr(r?.name)),
        el('p', { class: 'm2d-desc' }, tr(r?.description))),
      el('section', {}, el('h4', {}, t('2d.objects')),
        items.length ? el('ul', { class: 'm2d-list' }, ...items.map((i) => {
          const d = i.describe2D?.() || { name: i.id };
          const p = i.prompt?.();
          return el('li', {}, el('button', { class: 'm2d-item', type: 'button', 'data-key': i.id, onclick: () => this.interactions.trigger(i.id, { mode: '2d' }) },
            icon(KIND_ICON[i.kind] || 'eye'),
            el('span', { class: 'm2d-name' }, d.name),
            p ? el('span', { class: 'm2d-action' }, p.action) : null,
            d.status ? el('span', { class: 'm2d-status' }, d.status) : null));
        })) : el('p', { class: 'muted' }, t('2d.nothing'))),
      el('section', {}, el('h4', {}, t('2d.exits')),
        el('ul', { class: 'm2d-list' }, ...exits.map((x) => el('li', {}, el('button', {
          class: 'm2d-item' + (x.locked ? ' locked' : ''), type: 'button', 'data-key': 'exit:' + x.to,
          onclick: () => {
            if (x.locked) {
              this.interactions.trigger('door:' + x.doorId, { mode: '2d' });
              this.announce(x.canUnlock ? t('2d.unlocking') : t('door.locked') + ' — ' + x.hint);
              return;
            }
            if (x.doorId && !this.doors.get(x.doorId)?.open) { this.doors.open(x.doorId).then(() => this.go(x.to)); return; }
            this.go(x.to);
          },
        }, icon(x.canUnlock ? 'key' : x.locked ? 'lock' : 'door'), el('span', { class: 'm2d-name' }, x.name),
          el('span', { class: 'm2d-status' }, x.canUnlock ? t('act.unlockDoor') : x.locked ? t('door.locked') : t('2d.go'))))))),
    );
  }

  _exits() {
    const out = [];
    const name = (room) => tr(ROOMS[room]?.name);
    for (const d of DOORS) {
      const st = this.doors.get(d.id);
      const locked = st ? st.locked : d.initial.locked;
      const canUnlock = locked && !!d.requiresKey && this.state.hasItem(d.requiresKey) && !st?.animating;
      const hint = d.requiresKey ? t('door.needsKey') : tr(d.lockedHint);
      if (d.room === this.room && d.to) out.push({ doorId: d.id, to: d.to, name: name(d.to), locked, canUnlock, hint });
      if (d.to === this.room) out.push({ doorId: null, to: d.room, name: name(d.room), locked: false });
    }
    return out;
  }
}
