import { NARRATION_TIMING } from '../data/memories.js';

/**
 * First-person narration with the Web Speech API (fr-FR / en voices).
 *
 * - voices load asynchronously (voiceschanged) — we wait up to 1.5 s;
 * - segments are spoken one at a time, `onSegment(i)` fires when each starts
 *   so subtitles and memory cards stay in sync;
 * - a watchdog advances if the engine never reports `end` (some engines drop it);
 * - pause = cancel + remember the segment (speechSynthesis.pause is unreliable
 *   in Chromium); resume restarts the current segment;
 * - a new play() or stop() cancels everything (no duplicated speech);
 * - when speech is unavailable, disabled or blocked, the same segments run on
 *   a timer (subtitles only) and `onBlocked` lets the UI offer a manual start.
 */
export class Narrator {
  constructor({ settings }) {
    this.settings = settings;
    this.synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
    this.token = 0;
    this.voice = null;
    this.state = 'idle'; // idle | playing | paused | ended
    this.mode = 'none'; // speech | timed
  }

  get supported() { return !!(this.synth && typeof SpeechSynthesisUtterance !== 'undefined'); }

  /** Resolve the best voice for a language (async voice loading). */
  async voiceFor(lang) {
    if (!this.supported) return null;
    let voices = this.synth.getVoices();
    if (!voices.length) {
      voices = await new Promise((res) => {
        const done = () => { this.synth.removeEventListener?.('voiceschanged', done); res(this.synth.getVoices()); };
        this.synth.addEventListener?.('voiceschanged', done);
        setTimeout(done, 1500);
      });
    }
    const want = lang === 'en' ? 'en' : 'fr';
    const exact = voices.filter((v) => v.lang?.toLowerCase().startsWith(want === 'fr' ? 'fr-fr' : 'en-gb'));
    const any = voices.filter((v) => v.lang?.toLowerCase().startsWith(want));
    const pick = (list) => list.find((v) => /natural|neural|premium|enhanced|google|amélie|thomas|daniel/i.test(v.name)) || list.find((v) => v.localService) || list[0];
    return pick(exact) || pick(any) || null;
  }

  volume() {
    const v = this.settings.get('volume') || {};
    return Math.max(0, Math.min(1, (v.master ?? 0.8) * (v.narration ?? 0.9)));
  }

  /**
   * @param {string[]} texts segments
   * @param {{lang, onSegment, onEnd, onBlocked, startAt}} opts
   */
  async play(texts, { lang = 'fr', onSegment, onEnd, onBlocked, startAt = 0 } = {}) {
    this.stop();
    const token = ++this.token;
    this.texts = texts; this.lang = lang; this.cb = { onSegment, onEnd, onBlocked };
    this.index = startAt;
    this.state = 'playing';
    const wantSpeech = this.supported && this.settings.get('narrationVoice') !== false;
    if (wantSpeech) this.voice = await this.voiceFor(lang);
    if (token !== this.token) return;
    this.mode = wantSpeech && (this.voice || this.supported) ? 'speech' : 'timed';
    if (!wantSpeech && this.supported === false) onBlocked?.('unsupported');
    this._run(token);
  }

  _run(token) {
    if (token !== this.token || this.state !== 'playing') return;
    if (this.index >= this.texts.length) { this.state = 'ended'; this.cb.onEnd?.(); return; }
    const i = this.index;
    const text = this.texts[i];
    this.cb.onSegment?.(i, text);
    const est = Math.max(NARRATION_TIMING.minSegment, text.length / NARRATION_TIMING.charsPerSecond);
    const next = () => {
      if (token !== this.token || this.state !== 'playing' || this.index !== i) return;
      clearTimeout(this._watch);
      this.index = i + 1;
      this._gapT = setTimeout(() => this._run(token), NARRATION_TIMING.gap * 1000);
    };
    if (this.mode === 'speech') {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = this.voice?.lang || (this.lang === 'en' ? 'en-GB' : 'fr-FR');
      if (this.voice) u.voice = this.voice;
      u.rate = NARRATION_TIMING.rate; u.pitch = 0.95; u.volume = this.volume();
      let started = false;
      u.onstart = () => { started = true; };
      u.onend = next;
      u.onerror = (e) => {
        if (token !== this.token) return;
        if (e.error === 'interrupted' || e.error === 'canceled') return; // our own cancel
        // blocked (autoplay) or engine failure → continue on subtitles only
        this.mode = 'timed';
        this.cb.onBlocked?.(e.error || 'error');
        clearTimeout(this._watch);
        this._watch = setTimeout(next, est * 1000);
      };
      this.utterance = u; // keep a reference (GC bug in some engines)
      try { this.synth.speak(u); } catch { this.mode = 'timed'; this.cb.onBlocked?.('error'); }
      // watchdogs: never started (blocked / no voice) → subtitles only; never ended → advance
      this._startWatch = setTimeout(() => {
        if (started || token !== this.token || this.mode !== 'speech' || this.index !== i) return;
        this.synth.cancel(); this.mode = 'timed'; this.cb.onBlocked?.('not-allowed');
        clearTimeout(this._watch); this._watch = setTimeout(next, Math.max(0.5, est - 2.5) * 1000);
      }, 2500);
      this._watch = setTimeout(next, (est * 1.8 + 3) * 1000);
      if (this.mode === 'timed') { clearTimeout(this._watch); this._watch = setTimeout(next, est * 1000); }
    } else {
      this._watch = setTimeout(next, est * 1000);
    }
  }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    clearTimeout(this._watch); clearTimeout(this._gapT); clearTimeout(this._startWatch);
    if (this.supported) this.synth.cancel();
  }

  resume() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this._run(this.token);
  }

  /** Retry with speech after a manual user gesture (autoplay fallback). */
  retrySpeech() {
    if (!this.supported) return;
    this.mode = 'speech';
    clearTimeout(this._watch); clearTimeout(this._gapT);
    this.synth.cancel();
    if (this.state === 'ended') { this.index = 0; }
    this.state = 'playing';
    this._run(this.token);
  }

  replay() {
    clearTimeout(this._watch); clearTimeout(this._gapT);
    if (this.supported) this.synth.cancel();
    this.index = 0; this.state = 'playing';
    if (this.mode === 'timed' && this.supported && this.settings.get('narrationVoice') !== false) this.mode = 'speech';
    this._run(this.token);
  }

  setVolume() { /* applies from the next segment (utterance volume is fixed once speaking) */ }

  stop() {
    this.token++;
    clearTimeout(this._watch); clearTimeout(this._gapT); clearTimeout(this._startWatch);
    if (this.supported) { try { this.synth.cancel(); } catch { /* ignore */ } }
    this.state = 'idle';
  }
}
