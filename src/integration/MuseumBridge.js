/**
 * Integration boundary with the main museum application
 * (Le Musée des Souvenirs du Futur — Linkwalk fork, Vite + Three.js).
 *
 * Two supported hosting modes:
 *  1. Mounted module: the museum imports `mountCyberEscape(el, { bridge })`
 *     and passes its own adapter (session, wallet, navigation).
 *  2. Embedded (iframe): config comes from the URL; lifecycle events are sent
 *     with window.parent.postMessage to an explicitly allowed origin only.
 *
 * Security notes
 *  - No reward amounts, no production endpoints are hard-coded.
 *  - The client never grants Fragments. It only reports events; the backend
 *    validates answers and issues one HMAC-signed reward per challenge.
 *  - Incoming messages are accepted only from `allowedOrigin` and must match
 *    a known shape.
 */

export const LIFECYCLE = [
  'challenge_started', 'room_entered', 'object_inspected', 'computer_activated',
  'puzzle_completed', 'flag_validated', 'cabinet_unlocked', 'key_collected', 'door_unlocked', 'room_completed',
  'memory_restored', 'mission_completed', 'return_to_museum',
  // Phase 2 — memories across time
  'key_used', 'memory_recovered', 'network_connected', 'command_recovered', 'challenge_completed', 'cabinet_opened',
  'map_checkpoint', 'map_completed',
];

function readConfig() {
  const q = new URLSearchParams(location.search);
  const clean = (v, max = 128) => (v && /^[\w\-.:/]+$/.test(v) ? v.slice(0, max) : null);
  let returnUrl = null;
  try {
    const r = q.get('return');
    if (r) {
      const u = new URL(r, location.href);
      if (u.protocol === 'https:' || u.protocol === 'http:') returnUrl = u.href;
    }
  } catch { /* ignore malformed */ }
  let allowedOrigin = null;
  try { const o = q.get('origin'); if (o) allowedOrigin = new URL(o).origin; } catch { /* ignore */ }
  return {
    sessionId: clean(q.get('session')),
    challengeId: clean(q.get('challenge')) || 'aman-cyber-escape',
    returnUrl,
    allowedOrigin,
    validationEndpoint: null, // provided by the host adapter in production
    validationMode: q.get('validation') === 'remote' ? 'remote' : 'mock',
    // Mnémo AI: 'local' (deterministic guide, default), 'remote' or 'hybrid'.
    // The endpoint is a same-origin backend route provided by the host; the API key stays server-side.
    ai: { mode: ['remote', 'hybrid'].includes(q.get('ai')) ? q.get('ai') : 'local', endpoint: null, timeoutMs: 8000 },
    debug: q.has('debug'),
  };
}

export class MuseumBridge {
  /**
   * @param {object} opts
   * @param {object} [opts.adapter] host adapter: { onEvent(evt), validateAnswer({ sessionId, challengeId, answer }), returnToMuseum(), getWallet() }
   */
  constructor({ bus, adapter = null, config = {} } = {}) {
    this.bus = bus;
    this.config = { ...readConfig(), ...config };
    this.adapter = adapter;
    this.log = [];
    this.embedded = window.parent !== window;
    this.wallet = null;
    this._onMessage = this._onMessage.bind(this);
    window.addEventListener('message', this._onMessage);
  }

  get validationMode() {
    return this.adapter?.validateAnswer ? 'remote' : this.config.validationMode;
  }

  setSession(sessionId) {
    if (!this.config.sessionId) this.config.sessionId = sessionId;
  }

  /** Report a lifecycle event to the host. */
  emit(type, payload = {}) {
    if (!LIFECYCLE.includes(type)) console.warn('[bridge] unknown lifecycle event', type);
    const evt = {
      source: 'cyber-escape',
      version: 1,
      type,
      sessionId: this.config.sessionId,
      challengeId: this.config.challengeId,
      at: new Date().toISOString(),
      payload,
    };
    this.log.push(evt);
    if (this.log.length > 200) this.log.shift();
    this.bus?.emit('bridge:event', evt);
    try { this.adapter?.onEvent?.(evt); } catch (e) { console.error(e); }
    if (this.embedded && this.config.allowedOrigin) {
      window.parent.postMessage(evt, this.config.allowedOrigin);
    }
    if (this.config.debug) console.info('[bridge]', type, payload);
  }

  /** Ask the backend (through the host) to validate an answer. */
  async validateAnswer({ challengeId, answer }) {
    if (this.adapter?.validateAnswer) {
      return this.adapter.validateAnswer({ sessionId: this.config.sessionId, challengeId, answer });
    }
    if (this.config.validationEndpoint) {
      const res = await fetch(this.config.validationEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ sessionId: this.config.sessionId, challengeId, answer }),
      });
      if (!res.ok) throw new Error('validation-http-' + res.status);
      const data = await res.json();
      return { correct: data.correct === true };
    }
    throw new Error('no-remote-validator');
  }

  returnToMuseum() {
    this.emit('return_to_museum', {});
    if (this.adapter?.returnToMuseum) return this.adapter.returnToMuseum();
    if (this.config.returnUrl) location.assign(this.config.returnUrl);
    else this.bus?.emit('bridge:no-return');
  }

  _onMessage(e) {
    if (!this.config.allowedOrigin || e.origin !== this.config.allowedOrigin) return;
    const d = e.data;
    if (!d || typeof d !== 'object' || d.target !== 'cyber-escape') return;
    if (d.type === 'wallet:update' && Number.isFinite(d.balance)) {
      this.wallet = { balance: Math.max(0, Math.floor(d.balance)) };
      this.bus?.emit('wallet:update', this.wallet);
    }
  }

  dispose() {
    window.removeEventListener('message', this._onMessage);
  }
}

/** Development mock host: logs events and shows a fake wallet that never changes client-side. */
export function createDevMockAdapter() {
  return {
    onEvent(evt) { /* visible in the debug overlay through bus 'bridge:event' */ },
    getWallet() { return { balance: 0, mock: true }; },
  };
}
