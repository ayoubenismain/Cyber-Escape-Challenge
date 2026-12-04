/**
 * Minimal synchronous event bus shared by every module.
 * Keeps modules decoupled: the world, UI, audio and integration layers only
 * communicate through named events.
 */
export class EventBus {
  constructor() {
    this.listeners = new Map();
  }

  on(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(fn);
    return () => this.off(type, fn);
  }

  once(type, fn) {
    const off = this.on(type, (p) => {
      off();
      fn(p);
    });
    return off;
  }

  off(type, fn) {
    this.listeners.get(type)?.delete(fn);
  }

  emit(type, payload) {
    const set = this.listeners.get(type);
    if (set) for (const fn of [...set]) {
      try { fn(payload); } catch (err) { console.error(`[bus] ${type} listener failed`, err); }
    }
    const any = this.listeners.get('*');
    if (any) for (const fn of [...any]) fn({ type, payload });
  }

  clear() {
    this.listeners.clear();
  }
}
