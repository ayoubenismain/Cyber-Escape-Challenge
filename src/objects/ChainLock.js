import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const LINK = 0.052; // spacing between link centres

function chainAlong(mats, points, sag) {
  // sample a sagging curve from a list of anchor points
  const samples = [];
  for (let s = 0; s < points.length - 1; s++) {
    const a = points[s], b = points[s + 1];
    const len = a.distanceTo(b);
    const n = Math.max(2, Math.round(len / LINK));
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const p = a.clone().lerp(b, t);
      p.y -= sag * 4 * t * (1 - t) * Math.min(1, len);
      samples.push(p);
    }
  }
  samples.push(points[points.length - 1].clone());

  const geo = new THREE.TorusGeometry(0.019, 0.0062, 6, 12);
  geo.scale(1, 1.55, 1);
  const inst = new THREE.InstancedMesh(geo, mats.chain || mats.iron, samples.length - 1);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < samples.length - 1; i++) {
    const a = samples[i], b = samples[i + 1];
    const dirv = b.clone().sub(a).normalize();
    q.setFromUnitVectors(up, dirv);
    q2.setFromAxisAngle(dirv, i % 2 ? Math.PI / 2 : 0);
    q.premultiply(q2);
    m.compose(a.clone().lerp(b, 0.5), q, new THREE.Vector3(1, 1, 1));
    inst.setMatrixAt(i, m);
  }
  inst.castShadow = true;
  return inst;
}

/**
 * Chains crossing a door in an X plus a horizontal wrap, joined by a padlock.
 * Coordinates are local to the doorway (origin at threshold centre, +Z = player side).
 * Returns { group, chains[], padlock, shackle, unlockAnimation(t) helpers }.
 */
export function createChainLock(mats, { width, height }) {
  const group = new THREE.Group();
  group.name = 'chain-lock';
  const z = 0.14;
  const hw = width / 2 + 0.12;
  const centre = new THREE.Vector3(0.04, 1.1, z + 0.02);

  // eye bolts in the stone jambs
  const anchors = [
    new THREE.Vector3(-hw, height - 0.25, z - 0.04), new THREE.Vector3(hw, height - 0.25, z - 0.04),
    new THREE.Vector3(-hw, 0.45, z - 0.04), new THREE.Vector3(hw, 0.45, z - 0.04),
    new THREE.Vector3(-hw, 1.15, z - 0.04), new THREE.Vector3(hw, 1.15, z - 0.04),
  ];
  const eye = new THREE.TorusGeometry(0.026, 0.008, 6, 12);
  const bolt = new THREE.CylinderGeometry(0.012, 0.012, 0.08, 8);
  for (const a of anchors) {
    const e = new THREE.Mesh(eye, mats.iron); e.position.copy(a); e.position.z += 0.03; group.add(e);
    const b = new THREE.Mesh(bolt, mats.iron); b.rotation.x = Math.PI / 2; b.position.copy(a); group.add(b);
  }

  const chains = [
    chainAlong(mats, [anchors[0].clone().setZ(z), centre.clone().add(new THREE.Vector3(-0.03, 0.08, 0))], 0.05),
    chainAlong(mats, [anchors[1].clone().setZ(z), centre.clone().add(new THREE.Vector3(0.03, 0.08, 0))], 0.05),
    chainAlong(mats, [anchors[2].clone().setZ(z), centre.clone().add(new THREE.Vector3(-0.03, -0.06, 0))], 0.04),
    chainAlong(mats, [anchors[3].clone().setZ(z), centre.clone().add(new THREE.Vector3(0.03, -0.06, 0))], 0.04),
    chainAlong(mats, [anchors[4].clone().setZ(z + 0.01), centre.clone().add(new THREE.Vector3(-0.03, 0, 0.01))], 0.12),
    chainAlong(mats, [anchors[5].clone().setZ(z + 0.01), centre.clone().add(new THREE.Vector3(0.03, 0, 0.01))], 0.12),
  ];
  for (const c of chains) group.add(c);

  // padlock
  const padlock = new THREE.Group();
  padlock.position.copy(centre).add(new THREE.Vector3(0, -0.11, 0.035));
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.115, 0.1, 0.045, 3, 0.012), mats.brass);
  body.castShadow = true;
  padlock.add(body);
  const keyhole = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.01, 8), mats.black);
  keyhole.rotation.x = Math.PI / 2; keyhole.position.set(0, -0.015, 0.024);
  padlock.add(keyhole);
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.018, 0.01), mats.black);
  slot.position.set(0, -0.028, 0.024); padlock.add(slot);
  const shackle = new THREE.Group();
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 8, 16, Math.PI), mats.chain || mats.iron);
  arc.position.y = 0.08; shackle.add(arc);
  for (const sx of [-0.035, 0.035]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 8), mats.iron);
    leg.position.set(sx, 0.055, 0); shackle.add(leg);
  }
  padlock.add(shackle);
  group.add(padlock);

  return { group, chains, padlock, shackle, centre };
}
