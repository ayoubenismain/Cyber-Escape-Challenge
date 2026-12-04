import * as THREE from 'three';

/**
 * Builds room shells (floor, ceiling, walls with openings, wainscot, cornice)
 * into a StaticBuilder and registers wall colliders.
 *
 * Wall keys: n = z0 side (far, -Z), s = z1 side (+Z), w = x0 side, e = x1 side.
 * Openings: { c: centre along the wall axis, w: width, h: height, bottom: 0 }.
 */
export function buildRoomShell(sb, collision, mats, spec) {
  const {
    x0, x1, z0, z1, h, t = 0.3,
    walls = {}, wainscot = 1.15, cornice = true,
    wallMat = mats.plaster, floorMat = mats.floor, ceilingMat = mats.ceiling,
    floorUV = 2.4, wallUV = 3, noCeiling = false, beams = 0,
  } = spec;
  const W = x1 - x0, D = z1 - z0;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;

  // floor & ceiling
  sb.box(floorMat, W + t * 2, 0.1, D + t * 2, cx, -0.05, cz, { uv: floorUV, cast: false });
  if (!noCeiling) {
    sb.box(ceilingMat, W + t * 2, 0.2, D + t * 2, cx, h + 0.1, cz, { uv: 4, cast: false });
    for (let i = 1; i <= beams; i++) {
      const bz = z0 + (D / (beams + 1)) * i;
      sb.box(mats.wood, W, 0.32, 0.26, cx, h - 0.16, bz, { uv: 2, cast: false });
    }
  }

  const defs = {
    n: { axis: 'x', from: x0, to: x1, fixed: z0, inward: +1 },
    s: { axis: 'x', from: x0, to: x1, fixed: z1, inward: -1 },
    w: { axis: 'z', from: z0, to: z1, fixed: x0, inward: +1 },
    e: { axis: 'z', from: z0, to: z1, fixed: x1, inward: -1 },
  };

  for (const key of Object.keys(defs)) {
    const cfg = walls[key] || {};
    if (cfg.none) continue;
    const def = defs[key];
    const openings = [...(cfg.openings || [])].sort((a, b) => a.c - b.c);
    const faceOnly = !!cfg.faceOnly;
    const mat = cfg.material || wallMat;

    // place a box spanning [a,b] along the wall axis, [y0,y1] vertically,
    // with given depth measured from the inner face outward (positive) or inward (negative)
    const place = (material, a, b, y0, y1, depthOut, depthIn = 0, opts = {}) => {
      const len = b - a; if (len <= 0.001 || y1 - y0 <= 0.001) return null;
      const thickness = depthOut + depthIn;
      const centreOffset = (depthIn - depthOut) / 2; // relative to inner face along inward dir
      const along = (a + b) / 2;
      const across = def.fixed + def.inward * centreOffset;
      const y = (y0 + y1) / 2;
      if (def.axis === 'x') sb.box(material, len, y1 - y0, thickness, along, y, across, opts);
      else sb.box(material, thickness, y1 - y0, len, across, y, along, opts);
      return { along, across, len, thickness };
    };
    const collide = (a, b) => {
      if (def.axis === 'x') collision.addBox(a, def.fixed - def.inward * t, b, def.fixed, { tag: 'wall' });
      else collision.addBox(def.fixed - def.inward * t, a, def.fixed, b, { tag: 'wall' });
    };

    // segments between openings
    let cursor = def.from - (faceOnly ? 0 : t);
    const end = def.to + (faceOnly ? 0 : t);
    const segs = [];
    for (const o of openings) {
      const a = o.c - o.w / 2, b = o.c + o.w / 2;
      segs.push([cursor, a, 0, h]);
      const bottom = o.bottom || 0;
      if (bottom > 0) segs.push([a, b, 0, bottom, 'sill']);
      segs.push([a, b, bottom + o.h, h, 'lintel']);
      cursor = b;
    }
    segs.push([cursor, end, 0, h]);

    for (const [a, b, y0, y1, kind] of segs) {
      if (!faceOnly) {
        place(mat, a, b, y0, y1, t, 0, { uv: wallUV, cast: true });
        if (kind !== 'lintel') collide(a, b);
      }
      // interior wainscot panelling on solid parts (below windows too)
      if (wainscot && kind !== 'lintel') {
        const ia = Math.max(a, def.from), ib = Math.min(b, def.to);
        const top = Math.min(wainscot, y1);
        if (ib - ia > 0.05 && top > 0.2) {
          place(mats.wainscot, ia, ib, 0, top, 0, 0.035, { uv: wainscot, cast: false });
          place(mats.wood, ia, ib, top, top + 0.06, 0, 0.06, { uv: 1, cast: false });
          place(mats.wood, ia, ib, 0, 0.16, 0, 0.05, { uv: 1, cast: false });
        }
      }
      if (faceOnly && kind !== 'lintel') { /* collider provided by the owning room */ }
    }
    // cornice along the full wall top
    if (cornice) {
      place(mats.stoneTrim, def.from, def.to, h - 0.22, h, 0, 0.14, { uv: 1.5, cast: false });
      place(mats.stoneTrim, def.from, def.to, h - 0.34, h - 0.22, 0, 0.07, { uv: 1.5, cast: false });
    }
  }
}

/** Stone/wood surround for a doorway; returns nothing (static). */
export function buildDoorSurround(sb, mats, { x, z, w, h, inward = 1, axis = 'x', style = 'stone', pediment = false }) {
  const mat = style === 'stone' ? mats.stoneTrim : mats.wood;
  const depth = 0.12, side = style === 'stone' ? 0.24 : 0.12;
  const put = (along, y, len, hh, d, dz = 0) => {
    const across = z + inward * (d / 2 + dz);
    if (axis === 'x') sb.box(mat, len, hh, d, x + along, y, across, { uv: 1.2 });
    else sb.box(mat, d, hh, len, across, y, x + along, { uv: 1.2 });
  };
  // jambs
  put(-w / 2 - side / 2, h / 2, side, h, depth);
  put(w / 2 + side / 2, h / 2, side, h, depth);
  // head
  put(0, h + side / 2, w + side * 2, side, depth);
  if (pediment) {
    put(0, h + side + 0.09, w + side * 2 + 0.3, 0.18, depth + 0.1);
    put(0, h + side + 0.3, w + side * 2 - 0.1, 0.24, depth + 0.02);
    put(0, h + side + 0.47, w + side * 2 + 0.15, 0.1, depth + 0.12);
  }
  // plinth blocks
  put(-w / 2 - side / 2, 0.15, side + 0.05, 0.3, depth + 0.04);
  put(w / 2 + side / 2, 0.15, side + 0.05, 0.3, depth + 0.04);
}

/** Window with frame, mullions and luminous glass, set into an opening of a wall along Z (west/east walls). */
export function buildWindow(sb, mats, { x, zc, w, bottom, h, inward = 1 }) {
  const frameD = 0.12;
  const xf = x + inward * 0.02;
  // glass pane recessed in wall
  const glass = new THREE.PlaneGeometry(w, h);
  sb.mesh(glass, mats.windowGlass, new THREE.Vector3(x - inward * 0.1, bottom + h / 2, zc), new THREE.Euler(0, inward > 0 ? Math.PI / 2 : -Math.PI / 2, 0), null, { cast: false, receive: false });
  // frame
  const fr = 0.07;
  sb.box(mats.wood, frameD, fr, w, xf, bottom + fr / 2, zc, { uv: 1 });
  sb.box(mats.wood, frameD, fr, w, xf, bottom + h - fr / 2, zc, { uv: 1 });
  sb.box(mats.wood, frameD, h, fr, xf, bottom + h / 2, zc - w / 2 + fr / 2, { uv: 1 });
  sb.box(mats.wood, frameD, h, fr, xf, bottom + h / 2, zc + w / 2 - fr / 2, { uv: 1 });
  // mullions (grid)
  const cols = 2, rows = Math.max(2, Math.round(h / 0.6));
  for (let i = 1; i < cols; i++) sb.box(mats.wood, 0.05, h, 0.035, xf, bottom + h / 2, zc - w / 2 + (w / cols) * i, { uv: 1, cast: true });
  for (let j = 1; j < rows; j++) sb.box(mats.wood, 0.05, 0.035, w, xf, bottom + (h / rows) * j, zc, { uv: 1, cast: true });
  // sill
  sb.box(mats.stoneTrim, 0.32, 0.06, w + 0.2, x + inward * 0.1, bottom - 0.03, zc, { uv: 1 });
}
