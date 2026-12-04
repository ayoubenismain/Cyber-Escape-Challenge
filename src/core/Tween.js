/** Tiny frame-driven tween system (driven by the game loop, pauses with it). */
export const Ease = {
  linear: (t) => t,
  inQuad: (t) => t * t,
  outQuad: (t) => 1 - (1 - t) * (1 - t),
  inOutQuad: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  outCubic: (t) => 1 - (1 - t) ** 3,
  inOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  outBack: (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2,
};

export class Tweener {
  constructor() { this.items = new Set(); }

  /**
   * @param {{ duration: number, delay?: number, ease?: Function, onUpdate: (k:number, t:number)=>void }} o
   * @returns {Promise<void>} resolves when finished (or cancelled)
   */
  add({ duration, delay = 0, ease = Ease.inOutQuad, onUpdate, onStart }) {
    return new Promise((resolve) => {
      const item = { t: -delay, duration: Math.max(0.0001, duration), ease, onUpdate, onStart, resolve, started: false };
      this.items.add(item);
    });
  }

  wait(seconds) { return this.add({ duration: seconds, onUpdate: () => {} }); }

  update(dt) {
    for (const it of this.items) {
      it.t += dt;
      if (it.t < 0) continue;
      if (!it.started) { it.started = true; it.onStart?.(); }
      const raw = Math.min(1, it.t / it.duration);
      it.onUpdate(it.ease(raw), raw);
      if (raw >= 1) { this.items.delete(it); it.resolve(); }
    }
  }

  clear() { for (const it of this.items) it.resolve(); this.items.clear(); }
}
