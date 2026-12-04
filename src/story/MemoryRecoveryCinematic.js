import * as THREE from 'three';
import { el } from '../ui/dom.js';
import { t, tr, getLanguage } from '../i18n/index.js';
import { MEMORIES, PLATES } from '../data/memories.js';
import { plateCanvas } from '../ui/memoryArt.js';
import { Narrator } from '../audio/Narrator.js';
import { Ease } from '../core/Tween.js';

/**
 * Reusable memory-recovery sequence (overlay + narration).
 *
 * The overlay is plain DOM so the very same sequence runs in 3D, in the
 * accessible 2D mode and from the journal (replay). Memory cards fade in
 * blurred and sepia, then come into focus; colour and clarity increase as the
 * narration progresses. Controls: Passer, Pause/Reprendre, Rejouer la
 * narration, Volume — plus a manual "start the voice" button when the browser
 * blocks automatic speech.
 */
export class MemoryRecoveryCinematic {
  constructor({ root, settings, audio, bus }) {
    Object.assign(this, { root, settings, audio, bus });
    this.narrator = new Narrator({ settings });
    this.active = null;
  }

  get isOpen() { return !!this.active; }

  /**
   * @returns {Promise<{skipped:boolean}>} resolves when the sequence ends (or is skipped)
   */
  play(memoryId, { onEra, replay = false } = {}) {
    const mem = MEMORIES[memoryId];
    if (!mem) return Promise.resolve({ skipped: true });
    this.close(true);
    const lang = getLanguage();
    const segs = mem.segments;
    const texts = segs.map((s) => tr(s.text));

    const imgA = el('img', { class: 'mc-plate', alt: '' });
    const imgB = el('img', { class: 'mc-plate', alt: '' });
    const year = el('div', { class: 'mc-year' });
    const caption = el('div', { class: 'mc-caption' });
    const source = el('div', { class: 'mc-source' });
    const sub = el('p', { class: 'mc-sub', 'aria-live': 'polite' });
    const label = mem.speculative ? el('div', { class: 'mc-label' }, tr(mem.label)) : null;
    const progress = el('div', { class: 'mc-progress' }, el('span'));
    const btnSkip = el('button', { type: 'button', class: 'mc-btn' }, t('mc.skip'));
    const btnPause = el('button', { type: 'button', class: 'mc-btn', 'aria-pressed': 'false' }, t('mc.pause'));
    const btnReplay = el('button', { type: 'button', class: 'mc-btn' }, t('mc.replay'));
    const vol = el('input', { type: 'range', min: 0, max: 1, step: 0.05, value: this.settings.get('volume').narration, 'aria-label': t('mc.volume') });
    const btnVoice = el('button', { type: 'button', class: 'mc-btn mc-voice', hidden: true }, t('mc.startVoice'));
    const status = el('span', { class: 'mc-status', role: 'status' });
    const wrap = el('div', {
      class: 'memory-cine' + (mem.speculative ? ' future' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': tr(mem.title),
      'data-to': mem.to,
    },
      el('div', { class: 'mc-stage' }, imgA, imgB, el('div', { class: 'mc-vignette' }), el('div', { class: 'mc-flash' })),
      el('div', { class: 'mc-meta' }, year, caption, source),
      label,
      el('div', { class: 'mc-title' }, tr(mem.title)),
      sub,
      el('div', { class: 'mc-controls' }, btnSkip, btnPause, btnReplay, el('label', { class: 'mc-vol' }, el('span', {}, t('mc.volume')), vol), btnVoice, status),
      progress,
    );
    this.root.append(wrap);
    requestAnimationFrame(() => wrap.classList.add('in'));

    let front = imgA, back = imgB, current = null;
    const showPlate = (id) => {
      if (id === current) return;
      current = id;
      const plate = PLATES[id];
      back.src = plateCanvas(id, plate).toDataURL('image/jpeg', 0.86);
      back.classList.remove('show'); void back.offsetWidth; back.classList.add('show');
      front.classList.remove('show');
      [front, back] = [back, front];
      year.textContent = plate.year || '';
      caption.textContent = tr(plate.caption) || '';
      source.textContent = plate.source ? `${t('mc.source')} : ${plate.source}` : '';
      wrap.classList.toggle('no-meta', !plate.year && !tr(plate.caption));
      if (plate.art === 'year') onEra?.(mem.to);
    };

    this.audio.play('memory', { future: mem.speculative });
    return new Promise((resolve) => {
      let finished = false;
      const finish = async (skipped) => {
        if (finished) return; finished = true;
        this.narrator.stop();
        onEra?.(mem.to);
        wrap.classList.add('out');
        await new Promise((r) => setTimeout(r, this.settings.get('reducedMotion') ? 150 : 1100));
        wrap.remove();
        document.removeEventListener('keydown', onKey, true);
        this.active = null;
        resolve({ skipped });
      };
      const onKey = (e) => {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(true); }
        if (e.key === ' ' && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); togglePause(); }
      };
      const togglePause = () => {
        if (this.narrator.state === 'paused') { this.narrator.resume(); btnPause.textContent = t('mc.pause'); btnPause.setAttribute('aria-pressed', 'false'); wrap.classList.remove('paused'); }
        else if (this.narrator.state === 'playing') { this.narrator.pause(); btnPause.textContent = t('mc.resume'); btnPause.setAttribute('aria-pressed', 'true'); wrap.classList.add('paused'); }
        else if (this.narrator.state === 'ended') { this.narrator.replay(); }
      };
      document.addEventListener('keydown', onKey, true);
      btnSkip.onclick = () => finish(true);
      btnPause.onclick = togglePause;
      btnReplay.onclick = () => { btnPause.textContent = t('mc.pause'); wrap.classList.remove('paused'); clearTimeout(this._endT); this.narrator.replay(); };
      btnVoice.onclick = () => { btnVoice.hidden = true; status.textContent = ''; this.narrator.retrySpeech(); };
      vol.oninput = () => this.settings.setVolume('narration', +vol.value);
      const onSegment = (i, text) => {
        clearTimeout(this._endT);
        showPlate(segs[i].plate);
        if (this.settings.get('subtitles') !== false || this.narrator.mode === 'timed') sub.textContent = text;
        wrap.style.setProperty('--mc-k', String(i / Math.max(1, segs.length - 1)));
        progress.firstChild.style.width = `${((i + 1) / segs.length) * 100}%`;
      };
      const onEnd = () => { this._endT = setTimeout(() => finish(false), 1600); };
      const onBlocked = () => {
        if (this.settings.get('narrationVoice') === false) return;
        btnVoice.hidden = false;
        status.textContent = t('mc.voiceBlocked');
      };
      this.active = { memoryId, finish, replay };
      this.narrator.play(texts, { lang, onSegment, onEnd, onBlocked });
      btnSkip.focus({ preventScroll: true });
    });
  }

  close(silent) { if (this.active) this.active.finish(true); else if (!silent) this.narrator.stop(); }
}

/**
 * Game glue: plays the right memory at the right moment, once per save.
 *  - door unlocked with a key whose door has `memory` → camera focuses on the
 *    doorway while the padlock and chains fall, the door opens, then the
 *    sequence plays (no teleport); control returns at the same spot.
 *  - final key of the memory map → fade, return to the Hall of Time in front
 *    of the 2046 door, second sequence (see playReturnTo2046).
 *  - an interrupted sequence (reload) resumes on the next load.
 */
export class MemoryDirector {
  constructor(game) {
    this.game = game;
    this.cine = new MemoryRecoveryCinematic({ root: game.ui, settings: game.settings, audio: game.audio, bus: game.bus });
    game.bus.on('door:key-used', ({ id }) => this.onKeyUsed(id));
  }

  get busy() { return this.cine.isOpen || !!this._running; }

  async onKeyUsed(doorId) {
    const g = this.game;
    const d = g.doors.get(doorId);
    const memId = d?.cfg.memory;
    if (!memId || g.state.memorySeen(memId)) return;
    g.state.setFlag('memoryPending', memId);
    if (g.mode === '2d') {
      await waitFor(g.bus, 'door:opened', (e) => e.id === doorId, 9000);
      return this.play(memId);
    }
    if (g.mode !== 'explore' && g.mode !== 'cinematic') return this.play(memId);
    this._running = true;
    g.enterCinematic();
    // focus on the doorway while the lock falls (no teleport: a short step back at most)
    const cam = g.camera;
    const door = new THREE.Vector3(); d.root.getWorldPosition(door);
    const focus = door.clone().add(new THREE.Vector3(0, 1.25, 0));
    const from = cam.position.clone(), fromQ = cam.quaternion.clone();
    const flat = new THREE.Vector3(from.x - door.x, 0, from.z - door.z);
    const dist = flat.length();
    const to = from.clone();
    if (dist < 1.7) to.addScaledVector(flat.normalize(), Math.min(0.5, 1.7 - dist));
    const toQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(to, focus, new THREE.Vector3(0, 1, 0)));
    const reduced = g.settings.get('reducedMotion');
    await g.tweener.add({ duration: reduced ? 0.01 : 1.1, ease: Ease.inOutSine, onUpdate: (k) => { cam.position.lerpVectors(from, to, k); cam.quaternion.slerpQuaternions(fromQ, toQ, k); } });
    await waitFor(g.bus, 'door:opened', (e) => e.id === doorId, 9000);
    // gentle push towards the light of the doorway
    const p0 = cam.position.clone();
    const p1 = p0.clone().lerp(new THREE.Vector3(door.x, p0.y, door.z), 0.12);
    if (!reduced) g.tweener.add({ duration: 2.4, ease: Ease.inOutSine, onUpdate: (k) => cam.position.lerpVectors(p0, p1, k) });
    await g.tweener.wait(reduced ? 0.1 : 0.9);
    await this.play(memId);
    // control returns where the camera is (near the opened door)
    g.controller.syncFromCamera();
    this._running = false;
    g.leaveCinematic();
  }

  /** Plays a memory (also used by the journal replay and in 2D). */
  async play(memId, { replay = false } = {}) {
    const g = this.game;
    const res = await this.cine.play(memId, { replay, onEra: (era) => { if (!replay) g.setEra(era); } });
    if (!replay) {
      const first = g.state.markMemory(memId);
      g.state.setFlag('memoryPending', null);
      if (first) {
        g.bridge.emit('memory_recovered', { memoryId: memId, skipped: res.skipped });
        g.bus.emit('memory:recovered', { id: memId });
      }
    }
    return res;
  }

  /** Called after a load: a sequence interrupted by a reload plays again once. */
  resumePending() {
    const pending = this.game.state.flag('memoryPending');
    if (pending && !this.game.state.memorySeen(pending)) setTimeout(() => this.playLocked(pending), 900);
  }

  /** Play with movement locked (3D) — control returns afterwards. */
  async playLocked(memId, opts) {
    const g = this.game;
    const lock = g.mode === 'explore';
    if (lock) g.enterCinematic();
    const res = await this.play(memId, opts);
    if (lock) { g.controller.syncFromCamera(); g.leaveCinematic(); }
    return res;
  }
}

function waitFor(bus, event, pred, timeout) {
  return new Promise((resolve) => {
    let off = null;
    const timer = setTimeout(() => { off?.(); resolve(null); }, timeout);
    off = bus.on(event, (e) => { if (pred(e)) { clearTimeout(timer); off?.(); resolve(e); } });
  });
}
