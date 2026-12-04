import { CHALLENGES } from './definitions.js';

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function normalize(answer, mode) {
  let a = String(answer ?? '').normalize('NFC');
  if (mode === 'upper-trim') a = a.trim().toUpperCase();
  else if (mode === 'trim') a = a.trim();
  else if (mode === 'lower-trim-space') a = a.trim().toLowerCase().replace(/\s+/g, ' ');
  return a.slice(0, 256); // hard cap — never send unbounded input anywhere
}

/**
 * Validates answers and applies challenge effects.
 * Answer validation is delegated to the integration bridge when it is in
 * 'remote' mode; the local hash check exists only for development.
 */
export class ChallengeService {
  constructor({ bus, state, bridge }) {
    this.bus = bus;
    this.state = state;
    this.bridge = bridge;
    this.defs = new Map(CHALLENGES.map((c) => [c.id, c]));
    this.pending = new Set();
  }

  get(id) { return this.defs.get(id); }

  /** Discoverable in-world content of a challenge (e.g. the flag hidden in a page source). */
  content(id) { return this.defs.get(id)?.content || {}; }

  list({ room, includeHidden = false } = {}) {
    return [...this.defs.values()].filter((c) => (!room || c.room === room) && (includeHidden || !c.hidden));
  }

  isSolved(id) { return this.state.isSolved(id); }

  /** @returns {Promise<{ ok: boolean, correct: boolean, already?: boolean, error?: string }>} */
  async submit(id, rawAnswer) {
    const def = this.defs.get(id);
    if (!def) return { ok: false, correct: false, error: 'unknown-challenge' };
    if (this.state.isSolved(id)) return { ok: true, correct: true, already: true };
    if (this.pending.has(id)) return { ok: false, correct: false, error: 'busy' };
    const answer = normalize(rawAnswer, def.normalize);
    if (!answer) return { ok: false, correct: false, error: 'empty' };

    this.pending.add(id);
    try {
      let correct = false;
      const remote = def.validation.mode === 'remote' || this.bridge.validationMode === 'remote';
      if (remote) {
        const res = await this.bridge.validateAnswer({ challengeId: id, answer });
        correct = !!res.correct;
      } else {
        // DEVELOPMENT MOCK — see definitions.js. Production uses 'remote'.
        if (def.validation.sha256) correct = (await sha256Hex(answer)) === def.validation.sha256;
        else if (def.content?.flag) correct = answer === normalize(def.content.flag, def.normalize);
        else correct = false;
      }
      const before = this.state.isSolved(id);
      this.state.recordAttempt(id, correct);
      this.bus.emit('challenge:attempt', { id, correct });
      if (correct && !before) this._solved(def);
      return { ok: true, correct };
    } catch (err) {
      console.warn('[challenge] validation failed', err);
      return { ok: false, correct: false, error: 'network' };
    } finally {
      this.pending.delete(id);
    }
  }

  _solved(def) {
    this.bridge.emit('puzzle_completed', { challengeId: def.id, category: def.category });
    this.bus.emit('challenge:solved', { id: def.id, def });
    for (const fx of def.effects || []) this.bus.emit('challenge:effect', { challenge: def.id, ...fx });
  }

  /** Re-apply effects of already-solved challenges after loading a save (no events to the bridge). */
  replaySolvedEffects() {
    for (const def of this.defs.values()) {
      if (!this.state.isSolved(def.id)) continue;
      for (const fx of def.effects || []) if (fx.type === 'unlockDoor' || fx.type === 'unlockCabinet') this.bus.emit('challenge:effect', { challenge: def.id, ...fx, silent: true });
    }
  }
}
