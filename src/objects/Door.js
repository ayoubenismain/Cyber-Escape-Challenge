import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { worldUV } from '../world/StaticBuilder.js';

/**
 * Antique wooden door leaf with real hinge pivot.
 * Returned `leaf` is a pivot Group positioned at the hinge; rotate `leaf.rotation.y`
 * to open (positive = swing towards -Z in the door's local frame).
 */
export function createDoorLeaf(mats, { width = 1.3, height = 2.5, thickness = 0.075, hinge = 'left', studs = false, style = 'panel' } = {}) {
  const pivot = new THREE.Group();
  pivot.name = 'door-pivot';
  const body = new THREE.Group();
  const dir = hinge === 'left' ? 1 : -1;
  body.position.x = dir * width / 2;
  pivot.add(body);

  const leafMat = style === 'metal' ? (mats.doorMetal || (mats.doorMetal = new THREE.MeshStandardMaterial({ color: 0x2b2e31, metalness: 0.55, roughness: 0.5 }))) : mats.doorWood;
  const slab = new THREE.BoxGeometry(width, height, thickness);
  worldUV(slab, 1.4, new THREE.Vector3(0.3, 0, 0));
  const slabMesh = new THREE.Mesh(slab, leafMat);
  slabMesh.position.y = height / 2;
  body.add(slabMesh);

  // raised rails & stiles on both faces
  const frameParts = [];
  const rail = (w, h, x, y) => frameParts.push([w, h, x, y]);
  const st = 0.13;
  rail(st, height, -width / 2 + st / 2, height / 2);
  rail(st, height, width / 2 - st / 2, height / 2);
  rail(width, st, 0, height - st / 2);
  rail(width, st * 1.6, 0, st * 0.8);
  rail(width, st, 0, height * 0.42);
  rail(width, st * 0.8, 0, height * 0.74);
  if (style !== 'metal') rail(st * 0.8, height, 0, height / 2); // centre muntin → 2 × 3 panels
  for (const side of [1, -1]) {
    for (const [w, h, x, y] of frameParts) {
      const g = new THREE.BoxGeometry(w, h, 0.018);
      worldUV(g, 1.4, new THREE.Vector3(x, y, 0));
      const m = new THREE.Mesh(g, leafMat);
      m.position.set(x, y, side * (thickness / 2 + (style === 'metal' ? 0.003 : 0.009)));
      body.add(m);
    }
  }

  // iron straps + studs (grand style only)
  const strapYs = style === 'grand' ? [height * 0.2, height * 0.82] : [];
  for (const y of strapYs) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(width * 0.92, 0.07, 0.012), mats.iron);
    s.position.set(-dir * width * 0.04, y, thickness / 2 + 0.024);
    body.add(s);
  }
  if (studs && strapYs.length) {
    const stud = new THREE.SphereGeometry(0.014, 8, 6);
    const inst = new THREE.InstancedMesh(stud, mats.iron, strapYs.length * 7);
    const m = new THREE.Matrix4(); let k = 0;
    for (const y of strapYs) for (let i = 0; i < 7; i++) {
      m.makeTranslation(-width * 0.42 + (width * 0.84 / 6) * i, y, thickness / 2 + 0.03);
      inst.setMatrixAt(k++, m);
    }
    body.add(inst);
  }

  // ring handle with backplate + keyhole escutcheon
  const hx = dir * (width / 2 - 0.16); // opposite the hinge
  const plate = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.2, 0.012, 2, 0.004), mats.iron);
  plate.position.set(hx, 1.05, thickness / 2 + 0.03);
  body.add(plate);
  let ring;
  if (style === 'grand') {
    ring = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.009, 8, 24), mats.iron);
    ring.position.set(hx, 0.99, thickness / 2 + 0.045);
    ring.rotation.x = 0.25;
  } else {
    ring = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.1, 4, 8), mats.brass);
    ring.rotation.z = Math.PI / 2;
    ring.position.set(hx - dir * 0.05, 1.03, thickness / 2 + 0.05);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.04, 8), mats.brass);
    neck.rotation.x = Math.PI / 2; neck.position.set(hx, 1.03, thickness / 2 + 0.03);
    body.add(neck);
  }
  body.add(ring);
  const key = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.02, 8), mats.black);
  key.rotation.x = Math.PI / 2; key.position.set(hx, 1.12, thickness / 2 + 0.04);
  body.add(key);
  // back handle
  const back = ring.clone(); back.position.z = -ring.position.z; body.add(back);

  // hinges
  for (const y of [0.3, height - 0.35]) {
    const hg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.012), mats.iron);
    hg.position.set(-dir * (width / 2 - 0.16), y, thickness / 2 + 0.024);
    body.add(hg);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 10), mats.iron);
    barrel.position.set(-dir * width / 2, y, thickness / 2);
    body.add(barrel);
  }

  body.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { pivot, body, handle: ring, width, height, thickness };
}

/**
 * Doorway assembly: leaf (or two leaves), a dark threshold "void" plane behind
 * when the door leads nowhere yet, and the collider rectangle.
 */
export function createDoorway(mats, { width, height, double = false, style = double ? 'grand' : 'panel' }) {
  const group = new THREE.Group();
  const leaves = [];
  if (double) {
    const lw = width / 2;
    const l = createDoorLeaf(mats, { width: lw, height, hinge: 'left', style });
    const r = createDoorLeaf(mats, { width: lw, height, hinge: 'right', style });
    l.pivot.position.x = -width / 2; r.pivot.position.x = width / 2;
    group.add(l.pivot, r.pivot);
    leaves.push({ ...l, sign: 1 }, { ...r, sign: -1 });
  } else {
    const l = createDoorLeaf(mats, { width, height, hinge: 'left', style });
    l.pivot.position.x = -width / 2;
    group.add(l.pivot);
    leaves.push({ ...l, sign: 1 });
  }
  return { group, leaves };
}
