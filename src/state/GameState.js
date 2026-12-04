import { storage } from '../core/storage.js';

const SAVE_KEY = 'session';
const SAVE_VERSION = 3;

function newSessionId() {
  if (crypto?.randomUUID) return crypto.randomUUID();
  return 'sess-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function freshState() {
  return {
    version: SAVE_VERSION,
    sessionId: newSessionId(),
    startedAt: null,
    updatedAt: null,
    entered: false, // has the player passed the entrance door
    room: 'hall',
    player: null, // { x, y, z, yaw, pitch }
    doors: {}, // id -> { locked, open }
    challenges: {}, // id -> { solved, attempts, solvedAt }
    clues: [], // ids of discovered clues (documents, files…)
    inspected: [], // object ids inspected at least once
    flags: {}, // free-form flags set by challenges / interactions
    computers: {}, // id -> { powered, booted, files: { path: content } }
    objective: 'enter',
    completed: false,
  };
}

/**
 * Single source of truth shared by the 3D mode, the 2D accessible mode,
 * the virtual computers and the integration bridge.
 */
export class GameState {
  constructor(bus) {
    this.bus = bus;
    this.state = freshState();
    this._saveTimer = null;
  }

  static hasSave() {
    const s = storage.get(SAVE_KEY);
    return !!(s && s.version === SAVE_VERSION && s.entered);
  }

  load() {
    const s = storage.get(SAVE_KEY);
    if (s && s.version === SAVE_VERSION) {
      this.state = { ...freshState(), ...s };
      return true;
    }
    return false;
  }

  reset() {
    this.state = freshState();
    storage.remove(SAVE_KEY);
    this.bus.emit('state:reset', this.state);
  }

  save() {
    clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => {
      this.state.updatedAt = Date.now();
      storage.set(SAVE_KEY, this.state);
    }, 250);
  }

  _changed(kind, detail) {
    this.save();
    this.bus.emit('state:changed', { kind, ...detail });
  }

  get(key) {
    return this.state[key];
  }

  set(key, value) {
    this.state[key] = value;
    this._changed(key, { value });
  }

  // ---- doors -------------------------------------------------------------
  doorState(id, fallback) {
    return this.state.doors[id] || fallback;
  }

  setDoor(id, patch) {
    this.state.doors[id] = { ...(this.state.doors[id] || {}), ...patch };
    this._changed('door', { id, door: this.state.doors[id] });
  }

  // ---- challenges --------------------------------------------------------
  challenge(id) {
    return this.state.challenges[id] || { solved: false, attempts: 0 };
  }

  recordAttempt(id, correct) {
    const c = { ...this.challenge(id) };
    c.attempts = (c.attempts || 0) + 1;
    if (correct && !c.solved) {
      c.solved = true;
      c.solvedAt = Date.now();
    }
    this.state.challenges[id] = c;
    this._changed('challenge', { id, challenge: c });
    return c;
  }

  isSolved(id) {
    return !!this.state.challenges[id]?.solved;
  }

  // ---- clues / inspection ------------------------------------------------
  addClue(id) {
    if (this.state.clues.includes(id)) return false;
    this.state.clues.push(id);
    this._changed('clue', { id });
    this.bus.emit('clue:discovered', { id });
    return true;
  }

  markInspected(id) {
    if (this.state.inspected.includes(id)) return false;
    this.state.inspected.push(id);
    this._changed('inspected', { id });
    return true;
  }

  setFlag(key, value = true) {
    this.state.flags[key] = value;
    this._changed('flag', { key, value });
  }

  flag(key) {
    return this.state.flags[key];
  }

  // ---- computers ---------------------------------------------------------
  computer(id) {
    if (!this.state.computers[id]) this.state.computers[id] = { powered: false, booted: false, files: {} };
    return this.state.computers[id];
  }

  patchComputer(id, patch) {
    Object.assign(this.computer(id), patch);
    this._changed('computer', { id, computer: this.computer(id) });
  }

  // ---- player ------------------------------------------------------------
  setPlayer(pose) {
    this.state.player = pose;
    this.save(); // silent: no event spam every frame
  }

  setRoom(room) {
    if (this.state.room === room) return;
    this.state.room = room;
    this._changed('room', { room });
  }
}
