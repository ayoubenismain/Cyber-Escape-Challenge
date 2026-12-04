import * as THREE from 'three';
import { StaticBuilder } from './StaticBuilder.js';
import { ensureModernMaterials } from '../assets/materials.js';
import { futureKey } from '../objects/ModernProps.js';
import { plaque } from '../objects/Furniture.js';

/**
 * The Lost Memory Map — hidden archive corridors behind the inner door of
 * Room II. A maze laid out on a character grid (one char = U metres):
 * '#' wall, ' ' floor. The east opening (col 14, row 7) meets the map door
 * of the 2026 lab at x = -12, z = -18.
 *
 * Exported data (grid, beacons, altar) is shared with MapMission, which owns
 * fog of war, navigation and progression.
 */
export const MAP_GRID = [
  '###############',
  '#     #   #   #',
  '##### # # # # #',
  '# #   # #   # #',
  '# # ### ##### #',
  '#   #       # #',
  '### # ## ## # #',
  '#   #   #      ',
  '# ## ## # #####',
  '#     # #     #',
  '##### # ##### #',
  '#   # #     # #',
  '# # # ##### # #',
  '# #         # #',
  '###############',
];
export const MAP_U = 1.2;
export const MAP_X0 = -30;
export const MAP_Z0 = -27;
export const MAP_ENTRY = { c: 14, r: 7 };
export const MAP_H = 3.0;

/** Landmarks (imagined 2026 → 2046 memories; labelled as such). */
export const BEACONS = [
  { id: 'research', c: 13, r: 13, color: 0x8fd8e6, year: '2030 ?', name: { fr: 'Recherche assistée par l’IA', en: 'AI-assisted research' } },
  { id: 'robots', c: 4, r: 8, color: 0xa8e6cf, year: '2035 ?', name: { fr: 'Robots d’assistance', en: 'Assistive robots' } },
  { id: 'medicine', c: 1, r: 13, color: 0xf2c7d6, year: '2038 ?', name: { fr: 'Médecine personnalisée', en: 'Personalised medicine' } },
  { id: 'city', c: 8, r: 6, color: 0xf3d98a, year: '2040 ?', name: { fr: 'Villes et énergies propres', en: 'Cities and clean energy' } },
];
export const ALTAR = { c: 1, r: 1 }; // every landmark and the altar sit in dead-end alcoves (never block a corridor)

export const cellCenter = (c, r) => new THREE.Vector3(MAP_X0 + c * MAP_U + MAP_U / 2, 0, MAP_Z0 + r * MAP_U + MAP_U / 2);
export const cellAt = (x, z) => ({ c: Math.floor((x - MAP_X0) / MAP_U), r: Math.floor((z - MAP_Z0) / MAP_U) });
export const isOpen = (c, r) => MAP_GRID[r]?.[c] === ' ';

export function buildMemoryMap(world) {
  const { collision } = world;
  const mats = ensureModernMaterials(world.mats);
  const g = new THREE.Group(); g.name = 'room:memory-map';
  const sb = new StaticBuilder();
  const W = MAP_GRID[0].length * MAP_U, D = MAP_GRID.length * MAP_U;
  const cx = MAP_X0 + W / 2, cz = MAP_Z0 + D / 2;

  const floorMat = new THREE.MeshStandardMaterial({ color: 0x14171f, roughness: 0.35, metalness: 0.4 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x3a4262, roughness: 0.6, metalness: 0.15, emissive: 0x161b36, emissiveIntensity: 1 });
  const capMat = new THREE.MeshBasicMaterial({ color: 0x5c6dc4 });
  const topMat = new THREE.MeshBasicMaterial({ color: 0x7f8fd6 });
  sb.box(floorMat, W, 0.1, D, cx, -0.05, cz, { uv: 2, cast: false });
  sb.box(mats.plasterCool, W, 0.2, D, cx, MAP_H + 0.1, cz, { uv: 4, cast: false });

  // walls: merge horizontal runs of '#'
  for (let r = 0; r < MAP_GRID.length; r++) {
    const row = MAP_GRID[r];
    let c = 0;
    while (c < row.length) {
      if (row[c] !== '#') { c++; continue; }
      let e = c; while (e + 1 < row.length && row[e + 1] === '#') e++;
      const x0 = MAP_X0 + c * MAP_U, x1 = MAP_X0 + (e + 1) * MAP_U;
      const z0 = MAP_Z0 + r * MAP_U, z1 = z0 + MAP_U;
      // the column shared with the 2026 lab stops short of its stone wall
      const xe = e === row.length - 1 ? Math.min(x1, -12.3) : x1;
      sb.box(wallMat, xe - x0, MAP_H, MAP_U, (x0 + xe) / 2, MAP_H / 2, (z0 + z1) / 2, { uv: 2 });
      // glowing outline: base trim on the floor and a light line under the ceiling (readable corridors)
      sb.box(capMat, xe - x0 + 0.06, 0.02, MAP_U + 0.06, (x0 + xe) / 2, 0.012, (z0 + z1) / 2, { cast: false });
      sb.box(topMat, xe - x0 + 0.03, 0.03, MAP_U + 0.03, (x0 + xe) / 2, MAP_H - 0.25, (z0 + z1) / 2, { cast: false });
      collision.addBox(x0, z0, xe, z1, { tag: 'wall' });
      c = e + 1;
    }
  }

  // floor grid of faint dots (memory traces)
  const dotGeo = new THREE.CircleGeometry(0.05, 10); dotGeo.rotateX(-Math.PI / 2);
  const dotMat = new THREE.MeshBasicMaterial({ color: 0x5a6cc8, transparent: true, opacity: 0.55 });
  const opens = [];
  MAP_GRID.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === ' ') opens.push([c, r]); }));
  const dots = new THREE.InstancedMesh(dotGeo, dotMat, opens.length);
  const m4 = new THREE.Matrix4();
  opens.forEach(([c, r], i) => { const p = cellCenter(c, r); m4.makeTranslation(p.x, 0.006, p.z); dots.setMatrixAt(i, m4); });
  g.add(dots);

  // beacons
  const beacons = {};
  for (const b of BEACONS) {
    const p = cellCenter(b.c, b.r);
    const grp = new THREE.Group(); grp.position.copy(p); g.add(grp);
    grp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.9, 20), mats.metalDark)).position.y = 0.45;
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x3a3f5a });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.015, 8, 40), ringMat); ring.rotation.x = Math.PI / 2; ring.position.y = 0.92; grp.add(ring);
    const crystalMat = new THREE.MeshStandardMaterial({ color: 0x30344a, emissive: b.color, emissiveIntensity: 0.12, roughness: 0.2, metalness: 0.3 });
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.17), crystalMat); crystal.position.y = 1.32; grp.add(crystal);
    const light = new THREE.PointLight(b.color, 0.35, 4.5, 2); light.position.y = 1.4; grp.add(light);
    const proxy = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.7, 0.7), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    proxy.position.y = 0.85; grp.add(proxy);
    collision.addRect(p.x, p.z, 0.6, 0.6);
    const setActive = (on) => {
      crystalMat.emissiveIntensity = on ? 1.6 : 0.12; ringMat.color.setHex(on ? b.color : 0x3a3f5a);
      light.intensity = on ? 2.4 : 0.35;
    };
    beacons[b.id] = { group: grp, crystal, ring, setActive, def: b };
    world.animate('memory-map', (dt, time) => { crystal.rotation.y += dt * 0.6; crystal.position.y = 1.32 + Math.sin(time * 1.3 + b.c) * 0.04; });
  }

  // final altar with the 2046 key
  const ap = cellCenter(ALTAR.c, ALTAR.r);
  const altar = new THREE.Group(); altar.position.copy(ap); g.add(altar);
  altar.add(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.95, 24), mats.shellWhite)).position.y = 0.475;
  const haloMat = new THREE.MeshBasicMaterial({ color: 0x3a3f5a, transparent: true, opacity: 0.8 });
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.012, 8, 48), haloMat); halo.rotation.x = Math.PI / 2; halo.position.y = 1.0; altar.add(halo);
  const key = futureKey(mats); key.scale.setScalar(2.2); key.position.y = 1.18; altar.add(key);
  const altarLight = new THREE.PointLight(0xbfeaf2, 0.4, 5, 2); altarLight.position.y = 1.6; altar.add(altarLight);
  const altarProxy = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.6, 0.8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  altarProxy.position.y = 0.8; altar.add(altarProxy);
  collision.addRect(ap.x, ap.z, 0.75, 0.75);
  const setAltarReady = (on) => { haloMat.color.setHex(on ? 0xbfeaf2 : 0x3a3f5a); altarLight.intensity = on ? 2.6 : 0.4; };
  world.animate('memory-map', (dt, time) => { key.rotation.y += dt * 0.8; key.position.y = 1.18 + Math.sin(time * 1.6) * 0.03; halo.rotation.z += dt * 0.3; });

  const sign = plaque(mats, ['CARTOGRAPHIE DES SOUVENIRS', '2026 → 2046 · scénario imaginé'], { w: 0.9, h: 0.22, bg: '#151a2a', fg: '#bfc9f2', font: '28px Inter, "Segoe UI", Arial, sans-serif' });
  const sp = cellCenter(12, 7); sign.position.set(sp.x, 2.2, MAP_Z0 + 7 * MAP_U + 0.02); g.add(sign);

  // ambient: cool sky/ground fill for the whole maze, cold fills near the entrance + dust
  const hemi = new THREE.HemisphereLight(0x8a9ae0, 0x141826, 0.9); hemi.position.set(cx, MAP_H, cz); g.add(hemi);
  world.animate('memory-map', () => { hemi.intensity = world.visibleRoom === 'memory-map' ? 0.9 : 0; });
  const fill = new THREE.PointLight(0x6f7fd8, 3, 9, 1.6); fill.position.copy(cellCenter(12, 7)).setY(2.6); g.add(fill);
  const fill2 = new THREE.PointLight(0x6f7fd8, 2.2, 10, 1.6); fill2.position.copy(cellCenter(6, 7)).setY(2.6); g.add(fill2);
  world._dust(g, new THREE.Box3(new THREE.Vector3(MAP_X0 + 0.5, 0.3, MAP_Z0 + 0.5), new THREE.Vector3(MAP_X0 + W - 0.5, MAP_H - 0.2, MAP_Z0 + D - 0.5)), world.quality === 'high' ? 140 : 60);

  g.add(sb.build('memory-map-static'));
  world.root.add(g);
  world.rooms['memory-map'] = g;
  world.memoryMap = { beacons, altar, key, setAltarReady };
  return g;
}
