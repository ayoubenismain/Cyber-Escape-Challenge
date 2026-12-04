import * as THREE from 'three';
import { Ease } from '../core/Tween.js';
import { t, tr, getLanguage } from '../i18n/index.js';
import { el } from '../ui/dom.js';
import { ITEMS } from '../data/items.js';
import { buildMemoryMap, MAP_GRID, MAP_ENTRY, BEACONS, ALTAR, cellAt, cellCenter, isOpen, MAP_U } from '../world/MemoryMap.js';

/**
 * The Lost Memory Map.
 *
 *  - fog of war: ~10 % of the corridors are known on entry; walking reveals
 *    the cells around the player, activating a landmark reveals its area.
 *  - Mnémo AI (through the communicator) gives navigation hints computed from
 *    the real maze (shortest path to the next landmark, relative to the
 *    player's facing) — on request only (C key, map button, hint button).
 *  - all landmarks activated → the 2046 key can be taken → cinematic return to
 *    the Hall of Time → second memory narration (2026 → 2046).
 *
 * Persistent in GameState.map: { cells: [index], checkpoints: [beaconId], completed, returned }.
 */
const ROOM = 'memory-map';
const KEY = 'key_2046_entry';
const MEMORY = 'memory-2026-2046';
const COLS = MAP_GRID[0].length, ROWS = MAP_GRID.length;
const idx = (c, r) => r * COLS + c;
const OPEN = [];
MAP_GRID.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === ' ') OPEN.push(idx(c, r)); }));

export class MapMission {
  constructor(game) {
    this.game = game;
    this.state = game.state; this.bus = game.bus; this.bridge = game.bridge; this.audio = game.audio; this.tweener = game.tweener;
    this.busy = false;
    this.revealed = new Set(this.mp.cells || []);
    this._buildHUD();
    this._bind();
  }

  get mp() { return this.state.mapState(); }
  get activated() { return new Set(this.mp.checkpoints || []); }
  get allBeacons() { return BEACONS.every((b) => this.activated.has(b.id)); }
  get percent() { return Math.round((this.revealed.size / OPEN.length) * 100); }

  _bind() {
    const b = this.bus;
    b.on('door:unlocked', ({ id }) => { if (id === ITEMS.key_memory_map.opens) this.game.setObjective('explore-map'); });
    b.on('state:changed', ({ kind, room }) => {
      if (kind !== 'room') return;
      this._setHUDVisible(room === ROOM);
      if (room === ROOM) this._onEnter();
      if (room === 'room-2046') { this.game.narrate('room2046', { once: true }); this.game.setObjective('discover-2046'); }
    });
    b.on('state:reset', () => { this.revealed = new Set(); });
    const I = this.game.input;
    I.onAction('KeyM', () => { if (this.game.mode === 'explore' && this.state.get('room') === ROOM) { this.hud.classList.toggle('big'); this._draw(); return true; } return false; });
    I.onAction('KeyC', () => { if (this.game.mode === 'explore' && this.state.get('room') === ROOM) { this.askAI(); return true; } return false; });
  }

  // ---------------------------------------------------------------- build
  install(world) {
    buildMemoryMap(world);
    this.world = world;
    const mm = world.memoryMap;
    for (const id of this.activated) mm.beacons[id]?.setActive(true);
    mm.setAltarReady(this.allBeacons);
    if (this.mp.completed || this.state.hasItem(KEY)) mm.key.visible = false;
    if (!this.revealed.size) this._revealAround(MAP_ENTRY.c, MAP_ENTRY.r, 0, true); // seeds ~10 %
    this._register(mm);
    world.animate(ROOM, () => { this._track(); this.frame(); });
    this._draw();
  }

  _register(mm) {
    const I = this.game.interactions;
    for (const def of BEACONS) {
      I.register({
        id: 'beacon:' + def.id, room: ROOM, kind: 'beacon', object: mm.beacons[def.id].group, range: 2.4,
        prompt: () => (this.activated.has(def.id) ? null : { action: t('act.touchBeacon'), name: tr(def.name) }),
        action: () => this.activate(def.id),
        describe2D: () => ({ name: `${t('obj.beacon')} — ${tr(def.name)}`, status: this.activated.has(def.id) ? '✓' : '' }),
      });
    }
    I.register({
      id: 'item:' + KEY, room: ROOM, kind: 'item', object: mm.altar, range: 2.4,
      enabled: () => !this.mp.completed,
      prompt: () => (this.busy ? null : this.allBeacons ? { action: t('act.pickFutureKey'), name: '' } : { action: t('act.examine'), name: t('obj.altar'), locked: true }),
      action: () => this.takeKey(),
      describe2D: () => ({ name: t('obj.altar'), status: this.allBeacons ? '' : t('door.locked') }),
    });
  }

  // ---------------------------------------------------------------- fog of war
  _revealAround(c0, r0, radius, seed = false) {
    let changed = false;
    const add = (c, r) => { if (isOpen(c, r) && !this.revealed.has(idx(c, r))) { this.revealed.add(idx(c, r)); changed = true; } };
    if (seed) {
      // flood from the entrance until ~10 % of the corridors are known
      const target = Math.ceil(OPEN.length * 0.1);
      const q = [[c0, r0]]; const seen = new Set([idx(c0, r0)]);
      while (q.length && this.revealed.size < target) {
        const [c, r] = q.shift(); add(c, r);
        for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = idx(c + dc, r + dr); if (isOpen(c + dc, r + dr) && !seen.has(k)) { seen.add(k); q.push([c + dc, r + dr]); } }
      }
    } else {
      for (let r = r0 - radius; r <= r0 + radius; r++) for (let c = c0 - radius; c <= c0 + radius; c++) add(c, r);
    }
    if (changed) { this.state.patchMap({ cells: [...this.revealed] }); this._draw(); }
    return changed;
  }

  _track() {
    if (this.game.mode !== 'explore') return;
    const p = this.game.controller.pos;
    const { c, r } = cellAt(p.x, p.z);
    const key = c + ',' + r;
    if (key === this._lastCell) return;
    this._lastCell = key;
    this._revealAround(c, r, 1);
    this._draw();
  }

  // ---------------------------------------------------------------- landmarks
  activate(id) {
    if (this.activated.has(id)) return;
    const def = BEACONS.find((b) => b.id === id);
    this.state.patchMap({ checkpoints: [...this.activated, id] });
    this.world.memoryMap.beacons[id].setActive(true);
    this._revealAround(def.c, def.r, 3);
    this.audio.play('success');
    this.game.hud.toast(t('toast.beacon', { name: `${tr(def.name)} (${def.year})` }), { kind: 'success', iconName: 'hourglass', duration: 4200 });
    this.game.mode2d?.announce?.(t('toast.beacon', { name: tr(def.name) }));
    this.bridge.emit('map_landmark', { landmark: id, count: this.activated.size });
    if (this.allBeacons) {
      this.world.memoryMap.setAltarReady(true);
      this.game.setObjective('take-2046-key');
      this._say(getLanguage() === 'en' ? 'All landmarks are lit. The last memory is waiting for you: follow the corridors to the north-west.' : 'Tous les repères sont allumés. Le dernier souvenir vous attend : suivez les couloirs vers le nord-ouest.');
    } else this.game.setObjective('find-last-memory');
  }

  async takeKey() {
    if (this.busy || this.mp.completed) return;
    if (!this.allBeacons) {
      this.audio.play('doorLocked');
      this.game.hud.toast(t('toast.mapLocked'), { kind: 'locked', iconName: 'lock', duration: 4200 });
      this.game.mode2d?.announce?.(t('toast.mapLocked'));
      return;
    }
    this.busy = true;
    const key = this.world.memoryMap.key;
    this.audio.play('pickup');
    if (!this.game.settings.get('reducedMotion') && this.game.mode === 'explore') {
      const y0 = key.position.y;
      await this.tweener.add({ duration: 0.5, ease: Ease.outQuad, onUpdate: (k) => { key.position.y = y0 + k * 0.2; } });
    }
    key.visible = false;
    this.state.addItem(KEY);
    this.state.patchMap({ completed: true });
    this.busy = false;
    this.bridge.emit('key_collected', { itemId: KEY, room: ROOM });
    this.game.hud.toast(t('toast.futureKey'), { kind: 'success', iconName: 'key', duration: 3600 });
    this.game.mode2d?.announce?.(t('toast.futureKey'));
    await this.returnToHall();
  }

  /** Cinematic transition back to the Hall of Time, then the 2026 → 2046 memory. */
  async returnToHall() {
    const g = this.game;
    if (this.mp.returned) return;
    g.state.setFlag('memoryPending', MEMORY);
    const in2D = g.mode === '2d';
    if (!in2D) {
      g.enterCinematic();
      g.hud.toast(t('toast.returning'), { iconName: 'hourglass', duration: 2400 });
      await g.tweener.wait(g.settings.get('reducedMotion') ? 0.1 : 1.2);
      await g._fadeTo(1, g.settings.get('reducedMotion') ? 0.3 : 1.4);
    }
    // in front of the 2046 door
    g.controller.setPose({ x: 2.3, z: -10.9, yaw: 0, pitch: 0.06 });
    g.world.updateVisibility('central'); g._room = 'central';
    g.state.setRoom('central');
    this.state.patchMap({ returned: true });
    g.setObjective('unlock-2046');
    if (in2D) { g.mode2d.open('central'); await g.memories.play(MEMORY); return; }
    g.controller.applyCamera();
    await g._fadeTo(0, g.settings.get('reducedMotion') ? 0.3 : 1.6);
    await g.memories.play(MEMORY);
    g.controller.syncFromCamera?.();
    g.leaveCinematic();
  }

  /** After a reload: finish an interrupted return (key taken, not yet in the hall). */
  resume() {
    if (this.mp.completed && !this.mp.returned) this.returnToHall();
  }

  _onEnter() {
    if (this.state.addItem('communicator')) this.game.hud.toast(tr(ITEMS.communicator.name), { iconName: 'hint', duration: 3000 });
    this.game.narrate('map-entered', { once: true });
    this.game.setObjective(this.allBeacons ? 'take-2046-key' : this.activated.size ? 'find-last-memory' : 'explore-map');
    this._draw();
  }

  // ---------------------------------------------------------------- navigation (Mnémo AI)
  _target() {
    const next = BEACONS.filter((b) => !this.activated.has(b.id));
    if (!next.length) return this.mp.completed ? null : { c: ALTAR.c, r: ALTAR.r, name: t('obj.altar') };
    const p = this.game.controller.pos; const from = cellAt(p.x, p.z);
    let best = null;
    for (const b of next) { const path = this._path(from, b); if (path && (!best || path.length < best.path.length)) best = { ...b, path, name: tr(b.name) }; }
    return best;
  }

  _path(from, to) {
    const start = idx(from.c, from.r), goal = idx(to.c, to.r);
    const prev = new Map([[start, -1]]); const q = [start];
    while (q.length) {
      const k = q.shift(); if (k === goal) break;
      const c = k % COLS, r = Math.floor(k / COLS);
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = idx(c + dc, r + dr);
        const ok = isOpen(c + dc, r + dr) || n === goal;
        if (ok && !prev.has(n)) { prev.set(n, k); q.push(n); }
      }
    }
    if (!prev.has(goal)) return null;
    const out = []; for (let k = goal; k !== -1; k = prev.get(k)) out.push(k);
    return out.reverse();
  }

  /** Text hint: distance, compass bearing and the first turn relative to the player's facing. */
  navigationHint() {
    const en = getLanguage() === 'en';
    if (this.state.get('room') !== ROOM) return null;
    const tg = this._target();
    if (!tg) return en ? 'You have everything you need here. Head back to the Hall of Time.' : 'Vous avez tout ce qu’il faut ici. Retournez au Hall du Temps.';
    const p = this.game.controller.pos;
    const path = tg.path || this._path(cellAt(p.x, p.z), tg);
    if (!path || path.length < 2) return en ? `${tg.name} is right here.` : `${tg.name} est juste ici.`;
    const dist = Math.round((path.length - 1) * MAP_U);
    const to = cellCenter(tg.c, tg.r);
    const bearing = compass(to.x - p.x, to.z - p.z, en);
    // first leg of the path
    const a = path[0], b = path[Math.min(path.length - 1, 1)];
    const step = new THREE.Vector2((b % COLS) - (a % COLS), Math.floor(b / COLS) - Math.floor(a / COLS));
    let n = 1; while (n + 1 < path.length) { const s = new THREE.Vector2((path[n + 1] % COLS) - (path[n] % COLS), Math.floor(path[n + 1] / COLS) - Math.floor(path[n] / COLS)); if (!s.equals(step)) break; n++; }
    const yaw = this.game.controller.yaw;
    const fwd = new THREE.Vector2(-Math.sin(yaw), -Math.cos(yaw));
    const dot = fwd.x * step.x + fwd.y * step.y; const cross = fwd.x * step.y - fwd.y * step.x;
    const turn = dot > 0.7 ? (en ? 'go straight ahead' : 'avancez tout droit') : dot < -0.7 ? (en ? 'turn around' : 'faites demi-tour') : cross > 0 ? (en ? 'turn right' : 'tournez à droite') : (en ? 'turn left' : 'tournez à gauche');
    const leg = Math.round(n * MAP_U);
    return en
      ? `“${tg.name}” is ${bearing}, about ${dist} m along the corridors. First, ${turn} and continue about ${leg} m.`
      : `« ${tg.name} » se trouve ${bearing}, à environ ${dist} m par les couloirs. D’abord, ${turn} puis continuez sur ${leg} m environ.`;
  }

  hint() { return this.navigationHint(); }

  askAI() {
    const line = this.navigationHint();
    if (!line) return;
    this._say(line);
    this.bridge.emit('ai_navigation_hint', { room: ROOM });
  }

  _say(text) {
    this.game.hud.subtitle([{ speaker: 'Mnémo AI', text }], (l) => this.audio.play('mnemo', { length: l.text.length / 40 }));
    this.commLine.textContent = text;
    this.game.mode2d?.isOpen && this.game.mode2d.showHint(text);
  }

  // ---------------------------------------------------------------- HUD minimap
  _buildHUD() {
    this.canvas = el('canvas', { class: 'mm-canvas', width: COLS * 12, height: ROWS * 12, 'aria-hidden': 'true' });
    this.pct = el('span', { class: 'mm-pct' });
    this.found = el('span', { class: 'mm-found' });
    this.commLine = el('p', { class: 'mm-comm', 'aria-live': 'polite' });
    const ask = el('button', { class: 'mm-ask', type: 'button', onclick: () => this.askAI() }, el('kbd', {}, 'C'), ' ', t('comm.ask'));
    const toggle = el('button', { class: 'mm-toggle', type: 'button', onclick: () => { this.hud.classList.toggle('big'); this._draw(); } }, el('kbd', {}, 'M'), ' ', t('map.toggle'));
    this.hud = el('aside', { class: 'mm-hud', hidden: true, 'aria-label': t('map.title') },
      el('header', {}, el('b', {}, t('map.title')), this.pct),
      this.canvas, this.found, el('div', { class: 'mm-actions' }, ask, toggle), this.commLine);
    this.game.ui.append(this.hud);
  }

  _setHUDVisible(on) { this.hud.hidden = !on; if (on) this._draw(); }

  _draw() {
    if (!this.canvas || this.hud.hidden) return;
    const x = this.canvas.getContext('2d'); const S = 12;
    x.clearRect(0, 0, COLS * S, ROWS * S);
    x.fillStyle = 'rgba(10,12,22,0.85)'; x.fillRect(0, 0, COLS * S, ROWS * S);
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const known = this.revealed.has(idx(c, r));
      if (isOpen(c, r)) { if (known) { x.fillStyle = '#3b4a8c'; x.fillRect(c * S, r * S, S, S); } }
      else {
        // a wall is drawn once a neighbouring corridor is known
        const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dc, dr]) => c + dc >= 0 && c + dc < COLS && r + dr >= 0 && r + dr < ROWS && this.revealed.has(idx(c + dc, r + dr)));
        if (near) { x.fillStyle = '#7f8fd6'; x.fillRect(c * S + 1, r * S + 1, S - 2, S - 2); }
      }
    }
    for (const b of BEACONS) {
      if (!this.revealed.has(idx(b.c, b.r)) && !this.activated.has(b.id)) continue;
      x.fillStyle = this.activated.has(b.id) ? '#' + b.color.toString(16).padStart(6, '0') : '#9aa3c8';
      x.beginPath(); x.arc(b.c * S + S / 2, b.r * S + S / 2, 4, 0, Math.PI * 2); x.fill();
    }
    if (this.revealed.has(idx(ALTAR.c, ALTAR.r)) || this.allBeacons) { x.strokeStyle = this.allBeacons ? '#bfeaf2' : '#6a7090'; x.lineWidth = 2; x.strokeRect(ALTAR.c * S + 2, ALTAR.r * S + 2, S - 4, S - 4); }
    // player arrow
    const p = this.game.controller?.pos;
    if (p && this.state.get('room') === ROOM) {
      const px = ((p.x - (-30)) / MAP_U) * S, pz = ((p.z - (-27)) / MAP_U) * S;
      const yaw = this.game.controller.yaw;
      x.save(); x.translate(px, pz); x.rotate(-yaw); x.fillStyle = '#ffffff';
      x.beginPath(); x.moveTo(0, -6); x.lineTo(4, 5); x.lineTo(0, 3); x.lineTo(-4, 5); x.closePath(); x.fill(); x.restore();
    }
    this.pct.textContent = t('map.revealed', { p: this.percent });
    this.found.textContent = `${t('map.legend')} : ${this.activated.size} / ${BEACONS.length}`;
  }

  /** Called every frame while in the map (cheap: redraw only on movement). */
  frame() { if (!this.hud.hidden && this.game.mode === 'explore') { const p = this.game.controller.pos; const k = `${p.x.toFixed(1)},${p.z.toFixed(1)},${this.game.controller.yaw.toFixed(1)}`; if (k !== this._lastDraw) { this._lastDraw = k; this._draw(); } } }
}

function compass(dx, dz, en) {
  const a = Math.atan2(dx, -dz); // 0 = north (-Z), +90° = east
  const names = en
    ? ['to the north', 'to the north-east', 'to the east', 'to the south-east', 'to the south', 'to the south-west', 'to the west', 'to the north-west']
    : ['au nord', 'au nord-est', 'à l’est', 'au sud-est', 'au sud', 'au sud-ouest', 'à l’ouest', 'au nord-ouest'];
  return names[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8];
}
