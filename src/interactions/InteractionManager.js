import * as THREE from 'three';

/**
 * Generic interaction registry + centre-screen targeting.
 *
 * An interactable:
 * {
 *   id, room, kind,                      // kind: door | document | computer | power | drawer | item | ...
 *   object: Object3D,                    // every mesh below it is a ray target
 *   range?: number,                      // metres
 *   prompt(): { action, name, locked? } | null,
 *   action(ctx): void,                   // ctx = { mode: '3d' | '2d' }
 *   describe2D?(): { name, status? },    // used by the accessible 2D mode
 *   enabled?: boolean | () => boolean,
 *   passThroughIdle?: boolean,           // ray passes through while prompt() is null
 * }
 * Ray occlusion uses the collision walls so objects behind walls are ignored.
 */
export class InteractionManager {
  constructor({ bus, collision }) {
    this.bus = bus;
    this.collision = collision;
    this.items = new Map();
    this.targets = [];
    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = 4;
    this.current = null;
    this._frame = 0;
    this.enabled = true;
  }

  register(def) {
    const item = { range: 2.2, enabled: true, ...def };
    this.items.set(def.id, item);
    // first registration wins (e.g. a sticky note on a monitor keeps its own target)
    def.object.traverse((o) => { if ((o.isMesh || o.isInstancedMesh) && !o.userData.interactable) { o.userData.interactable = def.id; this.targets.push(o); } });
    return item;
  }

  unregister(id) {
    this.items.delete(id);
    this.targets = this.targets.filter((o) => o.userData.interactable !== id);
  }

  get(id) { return this.items.get(id); }

  inRoom(room) { return [...this.items.values()].filter((i) => i.room === room && this._isEnabled(i)); }

  _isEnabled(i) { return typeof i.enabled === 'function' ? i.enabled() : i.enabled; }

  _occluded(origin, dir, dist) {
    // 2D slab test against wall colliders
    for (const b of this.collision.boxes.values()) {
      if (!b.enabled || b.tag !== 'wall') continue;
      let tmin = 0, tmax = dist;
      for (const [o, d, mn, mx] of [[origin.x, dir.x, b.minX, b.maxX], [origin.z, dir.z, b.minZ, b.maxZ]]) {
        if (Math.abs(d) < 1e-8) { if (o < mn || o > mx) { tmin = Infinity; break; } continue; }
        let t1 = (mn - o) / d, t2 = (mx - o) / d;
        if (t1 > t2) [t1, t2] = [t2, t1];
        tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
        if (tmin > tmax) break;
      }
      if (tmin <= tmax && tmin < dist - 0.05) return true;
    }
    return false;
  }

  /** Pick at normalised device coords (default: screen centre). */
  pick(camera, ndc = { x: 0, y: 0 }) {
    this.raycaster.setFromCamera(ndc, camera);
    const hits = this.raycaster.intersectObjects(this.targets, false);
    for (const h of hits) {
      if (!h.object.visible || !isVisibleDeep(h.object)) continue;
      const item = this.items.get(h.object.userData.interactable);
      if (!item || !this._isEnabled(item)) continue;
      // e.g. an opened locker: no action left, so it must not hide the key inside it
      if (item.passThroughIdle && !item.prompt?.()) continue;
      if (h.distance > item.range) return null;
      if (this._occluded(this.raycaster.ray.origin, this.raycaster.ray.direction, h.distance)) return null;
      return item;
    }
    return null;
  }

  update(camera) {
    if (!this.enabled) { this._setCurrent(null); return; }
    if ((this._frame++ & 1) === 0) {
      const item = this.pick(camera);
      this._setCurrent(item);
    } else if (this.current) {
      this.bus.emit('interaction:prompt', this._promptFor(this.current));
    }
  }

  _promptFor(item) {
    if (!item) return null;
    const p = item.prompt?.();
    return p ? { id: item.id, kind: item.kind, ...p } : null;
  }

  _setCurrent(item) {
    const p = this._promptFor(item);
    this.current = p ? item : null;
    this.bus.emit('interaction:prompt', p);
  }

  /** Trigger the current target (E key / interact button). */
  interact(ctx = { mode: '3d' }) {
    const item = this.current;
    if (!item) return false;
    const p = this._promptFor(item);
    if (!p) return false;
    item.action(ctx); // may clear the current target (inspect / computer / terminal)
    this.bus.emit('interaction:used', { id: item.id, kind: item.kind });
    return true;
  }

  /** Trigger by id (2D mode, tap-to-interact). */
  trigger(id, ctx = { mode: '2d' }) {
    const item = this.items.get(id);
    if (!item || !this._isEnabled(item)) return false;
    item.action(ctx);
    this.bus.emit('interaction:used', { id, kind: item.kind });
    return true;
  }

  clearTarget() { this._setCurrent(null); }
}

function isVisibleDeep(o) {
  for (let p = o; p; p = p.parent) if (!p.visible) return false;
  return true;
}
