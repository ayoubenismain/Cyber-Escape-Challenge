import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/**
 * Rewrites UVs from object-space positions (box/tri-planar projection) so that
 * textures keep a constant real-world scale across differently sized meshes.
 * @param {number} scale metres covered by one texture tile
 */
export function worldUV(geo, scale = 1, offset = new THREE.Vector3()) {
  const pos = geo.attributes.position, nor = geo.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + offset.x, y = pos.getY(i) + offset.y, z = pos.getZ(i) + offset.z;
    const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
    let u, v;
    if (ny >= nx && ny >= nz) { u = x; v = z; }
    else if (nx >= nz) { u = z; v = y; }
    else { u = x; v = y; }
    uv[i * 2] = u / scale; uv[i * 2 + 1] = v / scale;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

function strip(geo) {
  // keep only attributes mergeGeometries can combine across sources
  const g = geo.index ? geo.toNonIndexed() : geo;
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  g.clearGroups();
  return g;
}

/**
 * Collects static geometry per material and merges it into a few draw calls.
 * Interactive objects are never added here: they keep their own meshes.
 */
export class StaticBuilder {
  constructor() {
    this.buckets = new Map(); // material -> { geos, cast, receive }
  }

  add(geo, material, { matrix, cast = true, receive = true } = {}) {
    let g = geo;
    if (matrix) { g = g.clone(); g.applyMatrix4(matrix); }
    if (!this.buckets.has(material)) this.buckets.set(material, { geos: [], cast: false, receive: false });
    const b = this.buckets.get(material);
    b.geos.push(strip(g));
    b.cast ||= cast; b.receive ||= receive;
    return this;
  }

  /** Axis-aligned (optionally Y-rotated) box with world-scale UVs. */
  box(material, w, h, d, x, y, z, { uv = 1, rotY = 0, rounded = 0, cast = true, receive = true } = {}) {
    const geo = rounded > 0
      ? new RoundedBoxGeometry(w, h, d, 2, Math.min(rounded, w / 2, h / 2, d / 2))
      : new THREE.BoxGeometry(w, h, d);
    if (rotY) geo.rotateY(rotY);
    worldUV(geo, uv, new THREE.Vector3(x, y, z));
    geo.translate(x, y, z);
    return this.add(geo, material, { cast, receive });
  }

  mesh(geo, material, position, rotation, scale, opts = {}) {
    const m = new THREE.Matrix4().compose(
      position || new THREE.Vector3(),
      new THREE.Quaternion().setFromEuler(rotation || new THREE.Euler()),
      scale || new THREE.Vector3(1, 1, 1),
    );
    return this.add(geo, material, { ...opts, matrix: m });
  }

  /** Merge everything collected so far into a group of meshes. */
  build(name = 'static') {
    const group = new THREE.Group();
    group.name = name;
    for (const [material, b] of this.buckets) {
      if (!b.geos.length) continue;
      const merged = mergeGeometries(b.geos, false);
      for (const g of b.geos) g.dispose();
      if (!merged) continue;
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = b.cast && !material.transparent;
      mesh.receiveShadow = b.receive;
      mesh.matrixAutoUpdate = false;
      group.add(mesh);
    }
    this.buckets.clear();
    return group;
  }
}
