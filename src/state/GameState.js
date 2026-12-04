import { storage } from '../core/storage.js';

const SAVE_KEY = 'session';
const SAVE_VERSION = 5;
const ERAS = ['2006', '2026', '2046'];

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
    inventory: [], // collected item ids (data/items.js)
    mission: {}, // room id -> persistent stage flags (see challenges/*Mission.js)
    era: '2006', // active visual era (UI theme) — advances with recovered memories
    memories: {}, // memory cinematic id -> { seen, at }
    map: null, // Lost Memory Map progress (see challenges/MapMission.js)
  };
}

/**
 * Save migrations. v3 saves come from the placeholder demo (drawer code →
 * Mnémo Restore → automatic door unlock). Its progress must not carry over,
 * otherwise room II could already be open, so only position, computer and
 * story flags are kept.
 */
function migrate(s) {
  if (!s || typeof s !== 'object') return null;
  if (s.version === SAVE_VERSION) return s;
  if (s.version === 4) {
    // v4 → v5: Room II/III became real rooms; the 2006 internal door was removed;
    // keys got per-door ids. Progress is preserved.
    const doors = { ...(s.doors || {}) };
    delete doors['archive-2007'];
    const rename = { 'key-room2': 'key_2026_entry' };
    const room = { 'vestibule-left': 'room-2026', 'vestibule-right': 'room-2046' }[s.room] || s.room || 'hall';
    const objectiveMap = { 'enter-next': 'unlock-door', 'room2-reached': 'unlock-door' };
    return {
      ...freshState(), ...s,
      version: SAVE_VERSION,
      doors,
      room,
      objective: objectiveMap[s.objective] || s.objective || 'enter',
      inventory: (s.inventory || []).map((i) => rename[i] || i),
      era: '2006',
      memories: {},
      map: null,
    };
  }
  if (s.version === 3) return migrate(migrateV3(s));
  return null;
}

function migrateV3(s) {
  {
    const base = freshState();
    const doors = { ...(s.doors || {}) };
    delete doors.left; // was opened by the demo challenge
    return {
      ...base,
      sessionId: s.sessionId || base.sessionId,
      startedAt: s.startedAt ?? null,
      entered: !!s.entered,
      room: s.room || 'hall',
      player: s.player || null,
      doors,
      computers: s.computers || {},
      flags: { narrated: s.flags?.narrated || [] },
      objective: s.entered ? 'explore' : 'enter',
      clues: (s.clues || []).filter((c) => !/^demo-|^example-|^pc:source-comment$/.test(c)),
      inspected: s.inspected || [],
      version: 4,
    };
  }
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
    const s = migrate(storage.get(SAVE_KEY));
    return !!(s && s.entered);
  }

  load() {
    const raw = storage.get(SAVE_KEY);
    const s = migrate(raw);
    if (s) {
      this.state = { ...freshState(), ...s };
      if (raw.version !== SAVE_VERSION) storage.set(SAVE_KEY, this.state);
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

  // ---- inventory ---------------------------------------------------------
  hasItem(id) { return this.state.inventory.includes(id); }

  /** @returns {boolean} true only the first time the item is added */
  addItem(id) {
    if (this.hasItem(id)) return false;
    this.state.inventory.push(id);
    this._changed('inventory', { id, added: true });
    return true;
  }

  removeItem(id) {
    if (!this.hasItem(id)) return false;
    this.state.inventory = this.state.inventory.filter((i) => i !== id);
    this._changed('inventory', { id, added: false });
    return true;
  }

  // ---- missions (per-room persistent stage flags) -----------------------
  mission(room) { return this.state.mission[room] || (this.state.mission[room] = {}); }

  /** Set a mission flag once. @returns {boolean} true if it changed */
  markMission(room, key, value = true) {
    const m = this.mission(room);
    if (m[key] === value) return false;
    m[key] = value;
    this._changed('mission', { room, key, value });
    return true;
  }

  // ---- era / memories / map -------------------------------------------
  /** Advance (never rewind) the visual era. */
  setEra(era) {
    if (!ERAS.includes(era) || ERAS.indexOf(era) <= ERAS.indexOf(this.state.era || '2006')) return false;
    this.state.era = era;
    this._changed('era', { era });
    return true;
  }

  memorySeen(id) { return !!this.state.memories?.[id]?.seen; }

  markMemory(id) {
    if (this.memorySeen(id)) return false;
    this.state.memories = { ...(this.state.memories || {}), [id]: { seen: true, at: Date.now() } };
    this._changed('memory', { id });
    return true;
  }

  mapState() { return this.state.map || (this.state.map = { cells: [], checkpoints: [], completed: false, node: null }); }

  patchMap(patch) {
    Object.assign(this.mapState(), patch);
    this._changed('map', {});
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
