/**
 * Procedural audio engine (Web Audio). No sample files are needed for the
 * prototype; each `play(name)` synthesises a short sound. A sample-based
 * override can be registered later with `registerSample(name, url)` without
 * changing call sites.
 *
 * Buses: master → { environment, interaction, narration }
 */
export class AudioManager {
  constructor(settings, bus) {
    this.settings = settings;
    this.bus = bus;
    this.ctx = null;
    this.samples = new Map();
    this.loops = new Map();
    bus.on('settings:changed', ({ key }) => { if (key === 'volume') this.applyVolumes(); });
  }

  /** Must be called from a user gesture. */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const c = this.ctx;
    this.master = c.createGain();
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 3;
    this.master.connect(comp).connect(c.destination);
    this.busses = {};
    for (const k of ['environment', 'interaction', 'narration']) {
      this.busses[k] = c.createGain(); this.busses[k].connect(this.master);
    }
    // shared noise buffer
    const len = c.sampleRate * 2;
    this.noise = c.createBuffer(1, len, c.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // brown noise
    this.brown = c.createBuffer(1, len, c.sampleRate);
    const b = this.brown.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; b[i] = last * 3.5; }
    // simple room reverb
    this.reverb = c.createConvolver();
    const ir = c.createBuffer(2, c.sampleRate * 2.2, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 3.2);
    }
    this.reverb.buffer = ir;
    this.reverbSend = c.createGain(); this.reverbSend.gain.value = 0.28;
    this.reverbSend.connect(this.reverb).connect(this.master);
    this.applyVolumes();
  }

  applyVolumes() {
    if (!this.ctx) return;
    const v = this.settings.get('volume');
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(v.master, t, 0.05);
    this.busses.environment.gain.setTargetAtTime(v.environment, t, 0.05);
    this.busses.interaction.gain.setTargetAtTime(v.interaction, t, 0.05);
    this.busses.narration.gain.setTargetAtTime(v.narration, t, 0.05);
  }

  async registerSample(name, url, bus = 'interaction') {
    if (!this.ctx) return;
    try {
      const buf = await (await fetch(url)).arrayBuffer();
      this.samples.set(name, { buffer: await this.ctx.decodeAudioData(buf), bus });
    } catch (e) { console.warn('[audio] sample failed', name, e); }
  }

  // ---------------------------------------------------------------- helpers
  _out(bus, wet = 0.3) {
    const g = this.ctx.createGain();
    g.connect(this.busses[bus]);
    if (wet > 0) { const s = this.ctx.createGain(); s.gain.value = wet; g.connect(s).connect(this.reverbSend); }
    return g;
  }
  _noise(dest, t, dur, { type = 'lowpass', freq = 800, q = 0.7, gain = 0.5, attack = 0.005, brown = false } = {}) {
    const c = this.ctx;
    const src = c.createBufferSource(); src.buffer = brown ? this.brown : this.noise;
    src.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(dest);
    src.start(t, Math.random()); src.stop(t + dur + 0.05);
    return { src, f, g };
  }
  _tone(dest, t, freq, dur, { type = 'sine', gain = 0.3, attack = 0.005, slide = 0 } = {}) {
    const c = this.ctx;
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.05);
    return o;
  }
  _click(dest, t, gain = 0.3, freq = 3000) {
    this._noise(dest, t, 0.02, { type: 'bandpass', freq, q: 2, gain, attack: 0.001 });
  }

  // ---------------------------------------------------------------- sounds
  play(name, opts = {}) {
    if (!this.ctx) return;
    const s = this.samples.get(name);
    if (s) {
      const src = this.ctx.createBufferSource(); src.buffer = s.buffer;
      src.connect(this._out(s.bus)); src.start(); return;
    }
    const fn = this['_' + name];
    if (fn) fn.call(this, this.ctx.currentTime + 0.01, opts);
  }

  _footstep(t, { run = false } = {}) {
    const out = this._out('environment', 0.15);
    const g = run ? 0.32 : 0.22;
    this._noise(out, t, 0.09, { freq: 520 + Math.random() * 200, gain: g, q: 1.2 });
    this._tone(out, t, 80 + Math.random() * 25, 0.08, { gain: g * 0.8 });
    if (Math.random() < 0.12) this._creak(t + 0.03, { short: true, gain: 0.05 }); // old boards
  }

  /** Stick-slip creak: a train of clicks through wood-like resonances. */
  _creak(t, { duration = 1.6, short = false, gain = 0.22, rateFrom = 28, rateTo = 70 } = {}) {
    const c = this.ctx;
    const dur = short ? 0.25 : duration;
    const out = this._out('interaction', 0.5);
    const bank = [520, 1180, 2300].map((f, i) => {
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * (0.95 + Math.random() * 0.1); bp.Q.value = 12 - i * 3;
      const g = c.createGain(); g.gain.value = [1, 0.6, 0.25][i];
      bp.connect(g).connect(out); return bp;
    });
    let time = t;
    while (time < t + dur) {
      const p = (time - t) / dur;
      const rate = rateFrom + (rateTo - rateFrom) * Math.sin(p * Math.PI) + (Math.random() - 0.5) * 12;
      const env = Math.sin(Math.min(1, p * 1.2) * Math.PI) * gain;
      const src = c.createBufferSource(); src.buffer = this.noise;
      const g = c.createGain();
      g.gain.setValueAtTime(env, time); g.gain.exponentialRampToValueAtTime(0.0001, time + 0.012);
      src.connect(g);
      for (const b of bank) g.connect(b);
      src.start(time, Math.random()); src.stop(time + 0.02);
      time += 1 / Math.max(8, rate);
    }
  }

  _doorOpen(t, { heavy = false } = {}) {
    // latch click, creak, low wood resonance
    const out = this._out('interaction', 0.4);
    this._click(out, t, 0.35, 1800);
    this._tone(out, t + 0.02, heavy ? 55 : 75, 0.4, { gain: 0.18 });
    this._creak(t + 0.15, { duration: heavy ? 2.6 : 1.5, gain: heavy ? 0.2 : 0.16, rateFrom: heavy ? 18 : 30, rateTo: heavy ? 46 : 70 });
  }

  _doorLocked(t) {
    const out = this._out('interaction', 0.3);
    for (let i = 0; i < 3; i++) {
      this._click(out, t + i * 0.09, 0.28, 1400 + Math.random() * 400);
      this._tone(out, t + i * 0.09, 110, 0.12, { gain: 0.1 });
    }
    this._chainRattle(t + 0.05, { count: 7, gain: 0.08, duration: 0.5 });
  }

  _chainRattle(t, { count = 26, gain = 0.12, duration = 1.4 } = {}) {
    const out = this._out('interaction', 0.35);
    for (let i = 0; i < count; i++) {
      const tt = t + Math.random() * duration * (i / count + 0.2);
      const base = 1800 + Math.random() * 2400;
      for (const k of [1, 2.13, 3.71]) this._tone(out, tt, base * k, 0.06 + Math.random() * 0.08, { gain: gain / k, type: 'sine' });
      this._click(out, tt, gain * 0.8, 4000);
    }
  }

  _unlock(t) {
    const out = this._out('interaction', 0.35);
    this._click(out, t, 0.4, 2600);
    this._tone(out, t, 1650, 0.25, { gain: 0.08 });
    this._click(out, t + 0.12, 0.3, 1900);
    this._chainRattle(t + 0.25, { count: 34, gain: 0.13, duration: 1.6 });
    this._noise(out, t + 1.1, 0.25, { freq: 300, gain: 0.25 }); // chains hit the floor
  }

  /** Solenoid bolt retracting inside the locker. */
  _latch(t) {
    const out = this._out('interaction', 0.35);
    this._tone(out, t, 120, 0.12, { gain: 0.12, type: 'square' });
    this._click(out, t + 0.02, 0.45, 1400);
    this._noise(out, t + 0.03, 0.12, { type: 'bandpass', freq: 700, q: 4, gain: 0.18 });
    this._click(out, t + 0.22, 0.35, 2400);
    this._tone(out, t + 0.22, 880, 0.12, { gain: 0.04 });
  }

  /** Small iron key lifted from velvet: soft scrape + metallic ring. */
  _pickup(t) {
    const out = this._out('interaction', 0.3);
    this._noise(out, t, 0.12, { type: 'bandpass', freq: 2600, q: 3, gain: 0.08 });
    for (const [f, d] of [[2350, 0.9], [3120, 0.6], [4480, 0.4]]) this._tone(out, t + 0.05, f, d, { gain: 0.025 });
  }

  /** Key inserted then turned in an old padlock. */
  _keyTurn(t) {
    const out = this._out('interaction', 0.35);
    this._noise(out, t, 0.35, { type: 'bandpass', freq: 3200, q: 2, gain: 0.07, attack: 0.05 });
    this._click(out, t + 0.45, 0.35, 1800);
    this._click(out, t + 0.62, 0.45, 1300);
    this._tone(out, t + 0.62, 210, 0.12, { gain: 0.08 });
  }

  /** Keypad press on the restoration terminal. */
  _termKey(t) {
    const out = this._out('interaction', 0.12);
    this._click(out, t, 0.18, 2800);
    this._tone(out, t, 1950, 0.05, { gain: 0.03, type: 'square' });
  }

  _paper(t) {
    const out = this._out('interaction', 0.15);
    for (let i = 0; i < 4; i++) this._noise(out, t + i * 0.05 + Math.random() * 0.03, 0.08 + Math.random() * 0.08, { type: 'highpass', freq: 2200 + Math.random() * 2000, gain: 0.08 + Math.random() * 0.06, attack: 0.01 });
  }

  _drawer(t, { close = false } = {}) {
    const out = this._out('interaction', 0.3);
    this._noise(out, t, 0.45, { type: 'bandpass', freq: 900, q: 3, gain: 0.12, attack: 0.08 });
    this._tone(out, t + (close ? 0.4 : 0.42), 140, 0.15, { gain: 0.15 });
    this._click(out, t + 0.42, 0.25, 2200);
  }

  _powerButton(t) {
    const out = this._out('interaction', 0.15);
    this._click(out, t, 0.4, 2500);
    this._click(out, t + 0.06, 0.25, 1800);
  }

  _crtOn(t) {
    const out = this._out('interaction', 0.2);
    this._tone(out, t, 60, 0.5, { gain: 0.3, slide: 0.6 }); // degauss thump
    this._noise(out, t, 0.6, { type: 'bandpass', freq: 120, q: 2, gain: 0.3, attack: 0.01 });
    this._tone(out, t + 0.1, 15000, 2.5, { gain: 0.006 }); // flyback whine (quiet)
  }

  _hdd(t) {
    const out = this._out('interaction', 0.1);
    for (let i = 0; i < 10; i++) this._click(out, t + i * (0.05 + Math.random() * 0.12), 0.08, 3500 + Math.random() * 1500);
  }

  _bootChime(t) {
    // original 4-note warm arpeggio (not any OS trademark sound)
    const out = this._out('interaction', 0.5);
    [261.6, 392, 523.3, 659.3].forEach((f, i) => {
      this._tone(out, t + i * 0.16, f, 1.6 - i * 0.2, { gain: 0.07, type: 'triangle', attack: 0.04 });
      this._tone(out, t + i * 0.16, f * 2, 0.9, { gain: 0.015, attack: 0.04 });
    });
  }

  _key(t) {
    const out = this._out('interaction', 0.05);
    this._click(out, t, 0.12 + Math.random() * 0.05, 2500 + Math.random() * 1500);
  }

  _uiClick(t) {
    const out = this._out('interaction', 0);
    this._click(out, t, 0.08, 3200);
  }

  _uiHover(t) {
    const out = this._out('interaction', 0);
    this._tone(out, t, 1800, 0.04, { gain: 0.012 });
  }

  _success(t) {
    const out = this._out('interaction', 0.6);
    this._tone(out, t, 523.3, 1.4, { gain: 0.1, type: 'triangle', attack: 0.02 });
    this._tone(out, t + 0.18, 784, 1.6, { gain: 0.08, type: 'triangle', attack: 0.02 });
    this._tone(out, t + 0.18, 1568, 1.0, { gain: 0.015 });
  }

  _error(t) {
    const out = this._out('interaction', 0.2);
    this._tone(out, t, 196, 0.25, { gain: 0.1, type: 'square' });
    this._tone(out, t + 0.12, 185, 0.3, { gain: 0.08, type: 'square' });
  }

  _osError(t) {
    const out = this._out('interaction', 0.1);
    this._tone(out, t, 440, 0.18, { gain: 0.07, type: 'triangle' });
    this._tone(out, t + 0.1, 330, 0.25, { gain: 0.06, type: 'triangle' });
  }

  /** Memory recovery: a slow, warm swell with a shimmer (environment bus). */
  _memory(t, { future = false } = {}) {
    const out = this._out('environment', 0.85);
    const root = future ? 220 : 196;
    for (const [m, g] of [[1, 0.05], [1.5, 0.035], [2, 0.03], [2.52, 0.018]]) this._tone(out, t, root * m, 7.5, { gain: g, type: 'sine', attack: 2.4 });
    for (let i = 0; i < 7; i++) this._tone(out, t + 1.2 + i * 0.42, root * 4 * [1, 1.25, 1.5, 2, 1.5, 1.25, 1][i], 1.6, { gain: 0.012, type: 'triangle', attack: 0.05 });
    this._noise(out, t, 6, { type: 'bandpass', freq: 1800, q: 0.6, gain: 0.02, attack: 2.5 });
  }

  /** Cable / RJ45 click into a port. */
  _plug(t) {
    const out = this._out('interaction', 0.1);
    this._click(out, t, 0.35, 2600); this._click(out, t + 0.05, 0.25, 4200);
    this._tone(out, t + 0.02, 880, 0.05, { gain: 0.03, type: 'square' });
  }

  _flashlight(t) {
    const out = this._out('interaction', 0);
    this._click(out, t, 0.25, 2000);
  }

  _mnemo(t, { length = 1 } = {}) {
    // soft synthetic "voice" blips — conveys presence, never information
    const out = this._out('narration', 0.4);
    const n = Math.min(14, 4 + Math.round(length * 6));
    for (let i = 0; i < n; i++) {
      const f = 300 + Math.random() * 260;
      this._tone(out, t + i * 0.085, f, 0.07, { gain: 0.035, type: 'sine', slide: 1 + (Math.random() - 0.5) * 0.3 });
      if (Math.random() < 0.15) this._noise(out, t + i * 0.085, 0.04, { type: 'bandpass', freq: 2500, q: 4, gain: 0.03 });
    }
  }

  // ---------------------------------------------------------------- ambience
  startAmbience() {
    if (!this.ctx || this.loops.has('ambience')) return;
    const c = this.ctx;
    const out = this._out('environment', 0.5);
    const src = c.createBufferSource(); src.buffer = this.brown; src.loop = true;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
    const g = c.createGain(); g.gain.value = 0.12;
    const lfo = c.createOscillator(); lfo.frequency.value = 0.07;
    const lfoG = c.createGain(); lfoG.gain.value = 0.05; lfo.connect(lfoG).connect(g.gain);
    src.connect(lp).connect(g).connect(out); src.start(); lfo.start();
    // wind through old windows
    const w = c.createBufferSource(); w.buffer = this.noise; w.loop = true;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 6;
    const wl = c.createOscillator(); wl.frequency.value = 0.05; const wlg = c.createGain(); wlg.gain.value = 250; wl.connect(wlg).connect(bp.frequency);
    const wg = c.createGain(); wg.gain.value = 0.012;
    w.connect(bp).connect(wg).connect(out); w.start(); wl.start();
    this.loops.set('ambience', [src, lfo, w, wl]);
    // occasional distant creaks
    this._ambTimer = setInterval(() => {
      if (Math.random() < 0.35 && this.ctx.state === 'running') this._creak(this.ctx.currentTime + 0.05, { duration: 0.5 + Math.random(), gain: 0.025 });
    }, 9000);
  }

  startComputerHum() {
    if (!this.ctx || this.loops.has('hum')) return;
    const c = this.ctx;
    const out = this._out('environment', 0.1);
    const src = c.createBufferSource(); src.buffer = this.noise; src.loop = true;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    const g = c.createGain(); g.gain.value = 0.018;
    const hum = c.createOscillator(); hum.frequency.value = 100; const hg = c.createGain(); hg.gain.value = 0.01;
    src.connect(lp).connect(g).connect(out); hum.connect(hg).connect(out);
    src.start(); hum.start();
    this.loops.set('hum', [src, hum]);
  }

  stopLoop(name) {
    for (const n of this.loops.get(name) || []) { try { n.stop(); } catch { /* */ } }
    this.loops.delete(name);
  }

  suspend() { this.ctx?.suspend(); }
  resume() { this.ctx?.resume(); }

  dispose() {
    clearInterval(this._ambTimer);
    for (const k of [...this.loops.keys()]) this.stopLoop(k);
    this.ctx?.close();
  }
}
