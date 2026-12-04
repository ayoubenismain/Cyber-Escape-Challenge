/**
 * 2D (XZ plane) collision world: the player is a circle, obstacles are
 * axis-aligned rectangles. Cheap, robust and sufficient for indoor rooms.
 * Colliders can be enabled/disabled (doors opening, chains falling).
 */
export class CollisionWorld {
  constructor() {
    this.boxes = new Map();
    this._id = 0;
  }

  /** @returns id */
  addBox(minX, minZ, maxX, maxZ, { tag = '', enabled = true } = {}) {
    const id = ++this._id;
    this.boxes.set(id, { minX: Math.min(minX, maxX), maxX: Math.max(minX, maxX), minZ: Math.min(minZ, maxZ), maxZ: Math.max(minZ, maxZ), tag, enabled });
    return id;
  }

  /** Rectangle centred at (x,z) with size (w,d), optionally rotated by 90° steps. */
  addRect(x, z, w, d, opts) {
    return this.addBox(x - w / 2, z - d / 2, x + w / 2, z + d / 2, opts);
  }

  setEnabled(id, enabled) {
    const b = this.boxes.get(id);
    if (b) b.enabled = enabled;
  }

  remove(id) { this.boxes.delete(id); }

  /** Resolve a circle against all boxes, mutating `pos` ({x, z}). */
  resolve(pos, radius) {
    for (let iter = 0; iter < 3; iter++) {
      let moved = false;
      for (const b of this.boxes.values()) {
        if (!b.enabled) continue;
        if (pos.x < b.minX - radius || pos.x > b.maxX + radius || pos.z < b.minZ - radius || pos.z > b.maxZ + radius) continue;
        const cx = Math.max(b.minX, Math.min(pos.x, b.maxX));
        const cz = Math.max(b.minZ, Math.min(pos.z, b.maxZ));
        let dx = pos.x - cx, dz = pos.z - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 >= radius * radius) continue;
        if (d2 < 1e-10) {
          // centre inside the box: push out along the smallest penetration
          const pen = [pos.x - b.minX, b.maxX - pos.x, pos.z - b.minZ, b.maxZ - pos.z];
          const m = Math.min(...pen);
          if (m === pen[0]) pos.x = b.minX - radius;
          else if (m === pen[1]) pos.x = b.maxX + radius;
          else if (m === pen[2]) pos.z = b.minZ - radius;
          else pos.z = b.maxZ + radius;
        } else {
          const d = Math.sqrt(d2);
          const push = radius - d;
          pos.x += (dx / d) * push; pos.z += (dz / d) * push;
        }
        moved = true;
      }
      if (!moved) break;
    }
    return pos;
  }

  /** Debug helper: list enabled boxes. */
  list() { return [...this.boxes.values()].filter((b) => b.enabled); }
}
