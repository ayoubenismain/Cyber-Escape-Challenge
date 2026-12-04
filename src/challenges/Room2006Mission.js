import { Ease } from '../core/Tween.js';
import { t, tr } from '../i18n/index.js';
import { ITEMS } from '../data/items.js';

/**
 * Room 01 (2006) — "Behind the visible web".
 *
 *   wall note → computer files → browser → page source → flag
 *   → physical terminal → locker unlocks → open locker → take key
 *   → back to the Hall of Time → unlock door II with the key → enter.
 *
 * Progress is a set of independent persistent flags (GameState.mission
 * ['room-2006']). The stage is *derived* from them, so reloading at any
 * point restores exactly what the player had — no duplicated key, no
 * re-locked locker, no reward replayed.
 *
 * Clue flags only drive objectives/narration/journal: a player who already
 * knows the flag can submit it straight away. The physical chain
 * (valid flag → locker → key → door) is always enforced.
 */
export const Room2006Stage = Object.freeze({
  NOT_STARTED: 'not_started',
  NOTE_DISCOVERED: 'note_discovered',
  FILE_CLUE_DISCOVERED: 'file_clue_discovered',
  ARCHIVES_VISITED: 'archives_visited',
  FLAG_DISCOVERED: 'flag_discovered',
  FLAG_VALIDATED: 'flag_validated',
  CABINET_OPENED: 'cabinet_opened',
  KEY_COLLECTED: 'key_collected',
  NEXT_DOOR_UNLOCKED: 'next_door_unlocked',
});

const ROOM = 'room-2006';
const CHALLENGE = 'room2006-web';
const KEY = 'key-room2';
const CABINET_OPEN_ANGLE = -1.75;

export class Room2006Mission {
  constructor(game) {
    this.game = game;
    this.state = game.state; this.bus = game.bus; this.bridge = game.bridge; this.audio = game.audio;
    this.tweener = game.tweener; this.interactions = game.interactions; this.challenges = game.challenges;
    this.content = this.challenges.content(CHALLENGE);
    this.busy = false;
    this._bind();
  }

  // ---------------------------------------------------------------- state
  get m() { return this.state.mission(ROOM); }

  stage() {
    const m = this.m; const S = Room2006Stage;
    if (m.doorUnlocked) return S.NEXT_DOOR_UNLOCKED;
    if (m.keyCollected) return S.KEY_COLLECTED;
    if (m.cabinetOpened) return S.CABINET_OPENED;
    if (m.flagValidated) return S.FLAG_VALIDATED;
    if (m.sourceInspected) return S.FLAG_DISCOVERED;
    if (m.archivesVisited) return S.ARCHIVES_VISITED;
    if (m.fileClue) return S.FILE_CLUE_DISCOVERED;
    if (m.noteRead) return S.NOTE_DISCOVERED;
    return S.NOT_STARTED;
  }

  /** Snapshot for debugging / tests / the host app. */
  snapshot() { return { stage: this.stage(), flags: { ...this.m }, inventory: [...this.state.get('inventory')] }; }

  _mark(key) {
    const changed = this.state.markMission(ROOM, key, true);
    if (changed) this.updateObjective();
    return changed;
  }

  // ---------------------------------------------------------------- wiring
  _bind() {
    const b = this.bus;
    b.on('clue:discovered', ({ id }) => {
      if (id === 'room2006-note') this._mark('noteRead');
      if (id === 'pc:report') this._mark('fileClue');
    });
    b.on('pc:page', ({ url }) => { if (url === this.content.page) this._mark('archivesVisited'); });
    b.on('pc:source', ({ url }) => {
      if (url !== this.content.page) return;
      this._mark('archivesVisited');
      if (this._mark('sourceInspected')) this.state.addClue('pc:archives-source');
    });
    b.on('challenge:solved', ({ id }) => {
      if (id !== CHALLENGE) return;
      this.state.markMission(ROOM, 'rewardEligible', true); // informational: the backend decides
      this.bridge.emit('flag_validated', { challengeId: id, room: ROOM });
    });
    b.on('challenge:effect', (fx) => { if (fx.type === 'unlockCabinet') this.unlockCabinet({ silent: !!fx.silent }); });
    b.on('door:unlocked', ({ id }) => {
      if (id !== ITEMS[KEY].opens) return;
      if (this._mark('doorUnlocked')) {
        this.bridge.emit('room_completed', { room: ROOM, challengeId: CHALLENGE });
        this.game.narrate('door-unlocked', { once: true });
      }
    });
    b.on('state:changed', ({ kind, room }) => { if (kind === 'room') this.onRoom(room); });
  }

  /** Called once the 2006 wing exists: registers interactables and restores visuals from the save. */
  install(world) {
    const p = world.mission2006;
    this.props = p;
    const m = this.m;
    // locker / terminal visuals from the saved state
    if (this.state.isSolved(CHALLENGE) && !m.flagValidated) this.state.markMission(ROOM, 'flagValidated', true);
    if (m.flagValidated) { this.state.markMission(ROOM, 'cabinetUnlocked', true); p.cabinet.setUnlocked(1); p.terminal.setStatus('unlocked'); }
    if (m.cabinetOpened) p.cabinet.pivot.rotation.y = CABINET_OPEN_ANGLE;
    if (m.keyCollected || this.state.hasItem(KEY)) { p.key.visible = false; if (!m.keyCollected) this.state.markMission(ROOM, 'keyCollected', true); }

    const I = this.interactions;
    I.register({
      id: 'terminal:2006', room: ROOM, kind: 'terminal', object: p.terminal.group, range: 2.2,
      prompt: () => ({ action: t('act.useTerminal'), name: '' }),
      action: (ctx) => this.game.openTerminal(p.terminal.screen, ctx),
      describe2D: () => ({ name: t('obj.terminal'), status: this.m.flagValidated ? t('rt.unlocked') : t('rt.locked') }),
    });
    // the key first: its proxy must win over the locker body behind it
    I.register({
      id: 'item:' + KEY, room: ROOM, kind: 'item', object: p.key, range: 2.0,
      enabled: () => !!this.m.cabinetOpened && !this.m.keyCollected,
      prompt: () => (this.busy ? null : { action: t('act.pickKey'), name: '' }),
      action: () => this.collectKey(),
      describe2D: () => ({ name: tr(ITEMS[KEY].name) }),
    });
    I.register({
      id: 'cabinet:2006', room: ROOM, kind: 'cabinet', object: p.cabinet.group, range: 2.2,
      prompt: () => {
        if (this.busy) return null;
        if (!this.m.cabinetUnlocked) return { action: t('act.examineLocker'), name: '', locked: true };
        if (!this.m.cabinetOpened) return { action: t('act.openLocker'), name: '' };
        return null;
      },
      action: () => this.useCabinet(),
      describe2D: () => ({
        name: t('obj.locker'),
        status: !this.m.cabinetUnlocked ? t('door.locked') : this.m.cabinetOpened ? t('door.open') : t('door.closed'),
      }),
    });
    this.updateObjective();
  }

  // ---------------------------------------------------------------- physical chain
  /** Correct flag → release the locker bolt (never opens the door, never grants the key). */
  async unlockCabinet({ silent = false } = {}) {
    this.state.markMission(ROOM, 'flagValidated', true);
    const first = this.state.markMission(ROOM, 'cabinetUnlocked', true);
    const p = this.props;
    if (!p) return;
    p.terminal.setStatus('unlocked');
    if (silent || !first) { p.cabinet.setUnlocked(1); this.updateObjective(); return; }
    this.audio.play('latch');
    await this.tweener.add({ duration: 0.45, delay: 0.25, ease: Ease.outBack, onUpdate: (k) => p.cabinet.setUnlocked(k) });
    this.bridge.emit('cabinet_unlocked', { cabinetId: 'cabinet-2006', room: ROOM });
    this.game.hud.toast(t('toast.cabinetUnlocked'), { kind: 'success', iconName: 'unlock', duration: 3600 });
    this.updateObjective();
  }

  async useCabinet() {
    if (this.busy) return;
    const p = this.props;
    if (!this.m.cabinetUnlocked) {
      this.audio.play('doorLocked');
      const z0 = p.cabinet.pivot.rotation.y;
      this.tweener.add({ duration: 0.35, ease: Ease.linear, onUpdate: (k) => { p.cabinet.pivot.rotation.y = z0 - Math.sin(k * 26) * 0.01 * (1 - k); } });
      this.game.hud.toast(t('toast.lockerLocked'), { kind: 'locked', iconName: 'lock', duration: 4200 });
      this.game.mode2d?.announce?.(t('toast.lockerLocked'));
      return;
    }
    if (this.m.cabinetOpened) return;
    this.busy = true;
    this.audio.play('creak', { duration: 1.0, gain: 0.16 });
    const reduced = this.game.settings.get('reducedMotion');
    await this.tweener.add({ duration: reduced ? 0.2 : 1.1, ease: Ease.inOutCubic, onUpdate: (k) => { p.cabinet.pivot.rotation.y = CABINET_OPEN_ANGLE * k; } });
    this.busy = false;
    this._mark('cabinetOpened');
    this.game.mode2d?.announce?.(t('toast.lockerOpened'));
  }

  async collectKey() {
    if (this.busy || this.m.keyCollected || !this.m.cabinetOpened) return;
    this.busy = true;
    const key = this.props.key;
    this.audio.play('pickup');
    if (!this.game.settings.get('reducedMotion') && this.game.mode === 'explore') {
      const y0 = key.position.y;
      await this.tweener.add({ duration: 0.35, ease: Ease.outQuad, onUpdate: (k) => { key.position.y = y0 + k * 0.08; key.rotation.y += 0.05; } });
      key.position.y = y0;
    }
    key.visible = false;
    this.state.addItem(KEY);
    this._mark('keyCollected');
    this.busy = false;
    this.bridge.emit('key_collected', { itemId: KEY, room: ROOM });
    this.game.hud.toast(t('toast.keyCollected'), { kind: 'success', iconName: 'key', duration: 3800 });
    this.game.mode2d?.announce?.(t('toast.keyCollected'));
    this.game.narrate('key-collected', { once: true });
  }

  /** Door interaction with the key (called by DoorController for `requiresKey` doors). */
  canUseKeyOn(doorCfg) { return !!doorCfg.requiresKey && this.state.hasItem(doorCfg.requiresKey); }

  onKeyUsed(doorId) {
    if (ITEMS[KEY].opens !== doorId) return;
    this.state.markMission(ROOM, 'keyUsed', true);
  }

  // ---------------------------------------------------------------- objectives
  onRoom(room) {
    if (room === ROOM) {
      this.state.markMission(ROOM, 'visited', true);
      clearTimeout(this._noteTimer);
      // give the player time to notice the note on their own first
      if (!this.m.noteRead) this._noteTimer = setTimeout(() => { this.state.markMission(ROOM, 'notePointed', true); this.updateObjective(); }, 20000);
    }
    if (room === 'vestibule-left' && this.m.doorUnlocked && this._mark('room2Reached')) this.game.narrate('room2-reached', { once: true });
    this.updateObjective(room);
  }

  /** Called when the wall note becomes the interaction target. */
  notePointed() { if (this.state.markMission(ROOM, 'notePointed', true)) this.updateObjective(); }

  objectiveFor(room = this.state.get('room')) {
    const m = this.m;
    if (m.room2Reached) return 'room2-reached';
    if (m.doorUnlocked) return 'enter-next';
    if (m.keyCollected) return room === 'central' || room?.startsWith('vestibule') ? 'unlock-door' : 'return-hall';
    if (m.cabinetOpened) return 'take-key';
    if (m.flagValidated) return 'open-cabinet';
    if (m.sourceInspected) return 'find-terminal';
    if (m.archivesVisited) return 'find-code';
    if (m.fileClue) return 'investigate-web';
    if (m.noteRead) return 'search-files';
    if (m.notePointed) return 'read-note';
    if (m.visited) return 'explore-2006';
    return null;
  }

  updateObjective(room) {
    const id = this.objectiveFor(room);
    if (id) this.game.setObjective(id);
  }

  // ---------------------------------------------------------------- hints (on request only)
  hint() {
    const H = this.challenges.get(CHALLENGE)?.hints || {};
    const m = this.m;
    const key = m.doorUnlocked ? 'enter' : m.keyCollected ? 'door' : m.cabinetOpened ? 'key' : m.flagValidated ? 'cabinet'
      : m.sourceInspected ? 'terminal' : m.archivesVisited ? 'source' : m.fileClue ? 'web' : m.noteRead ? 'files' : 'note';
    return H[key] ? tr(H[key]) : null;
  }
}
