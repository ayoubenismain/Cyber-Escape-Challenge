import * as THREE from 'three';
import { StaticBuilder } from './StaticBuilder.js';
import { buildRoomShell } from './Architecture.js';
import { ensureModernMaterials } from '../assets/materials.js';
import { plaque } from '../objects/Furniture.js';
import { ledStrip, canvasTex } from '../objects/ModernProps.js';
import { place } from './World.js';
import { getLanguage } from '../i18n/index.js';

/** Room footprint (mirror of Room II across the Hall of Time). */
export const ROOM_2046 = { x0: 4, x1: 12, z0: -21.5, z1: -13.3, h: 3.6 };

/**
 * Room III — 2046 (imagined future). Same stone shell as the museum, fitted
 * with a luminous floor, a holographic table, assistive robots and floating
 * spatial interfaces. Everything is labelled as an imagined scenario.
 * The room's cybersecurity challenge is intentionally NOT designed yet: a
 * clearly labelled "Horizon 46" station is the hook for it.
 */
export function buildWing2046(world) {
  const { collision } = world;
  const mats = ensureModernMaterials(world.mats);
  const g = new THREE.Group(); g.name = 'room:room-2046';
  const sb = new StaticBuilder();
  const R = ROOM_2046;
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xdfe4ea, roughness: 0.22, metalness: 0.25 });
  const panelMat = new THREE.MeshStandardMaterial({ color: 0xeef1f4, roughness: 0.35, metalness: 0.1 });

  // ---- vestibule behind the right door of the Hall of Time
  buildRoomShell(sb, collision, mats, {
    x0: 1.68, x1: 4, z0: -15.3, z1: -13.3, h: 2.8, wainscot: 0, cornice: false,
    floorMat, ceilingMat: mats.plasterCool, wallMat: mats.stone, wallUV: 2.6,
    walls: { s: { faceOnly: true, openings: [{ c: 2.3, w: 1.15, h: 2.45 }] }, e: { none: true } },
  });
  const sign = plaque(mats, ['SALLE III — 2046', 'Futur imaginé'], { w: 0.74, h: 0.24, bg: '#0f141c', fg: '#d6f4fa', font: '30px Inter, "Segoe UI", Arial, sans-serif' });
  sign.position.set(1.69, 1.62, -14.4); sign.rotation.y = Math.PI / 2; g.add(sign);

  // ---- main room
  buildRoomShell(sb, collision, mats, {
    ...R, wainscot: 0, cornice: false, floorMat, floorUV: 3, ceilingMat: mats.plasterCool, wallMat: mats.stone, wallUV: 2.6,
    walls: { w: { openings: [{ c: -14.3, w: 1.4, h: 2.5 }] } },
  });
  // white fitted panels on the north and east walls (future fit-out inside the old shell)
  for (let x = R.x0 + 0.9; x < R.x1 - 0.5; x += 1.25) sb.box(panelMat, 1.15, 2.6, 0.04, x, 1.5, R.z0 + 0.02);
  for (let z = R.z0 + 0.9; z < R.z1 - 0.5; z += 1.25) sb.box(panelMat, 0.04, 2.6, 1.15, R.x1 - 0.02, 1.5, z);
  // luminous floor lines
  for (const z of [-20.2, -17.4, -14.6]) g.add(place(ledStrip(mats.ledTeal, R.x1 - R.x0 - 0.6, { size: 0.02 }), (R.x0 + R.x1) / 2, 0.005, z));
  g.add(place(ledStrip(mats.ledViolet, R.x1 - R.x0 - 0.2), (R.x0 + R.x1) / 2, R.h - 0.06, R.z0 + 0.03));

  // ---- central holographic table
  const TX = 8, TZ = -17.6;
  const table = new THREE.Group(); table.position.set(TX, 0, TZ); g.add(table);
  table.add(new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.9, 0.85, 40), mats.shellWhite)).position.y = 0.425;
  table.add(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.02, 40), mats.ledTeal)).position.y = 0.86;
  const globe = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 2), new THREE.MeshBasicMaterial({ color: 0x8fe3f0, wireframe: true, transparent: true, opacity: 0.55 }));
  globe.position.y = 1.45; table.add(globe);
  const rings = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.48 + i * 0.1, 0.006, 6, 64), mats.holo);
    ring.position.y = 1.45; ring.rotation.set(Math.PI / 2 + i * 0.5, i * 0.7, 0); table.add(ring); rings.push(ring);
  }
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.66, 0.55, 40, 1, true), mats.holo); beam.position.y = 1.13; table.add(beam);
  collision.addRect(TX, TZ, 1.8, 1.8);
  world.animate('room-2046', (dt, time) => { globe.rotation.y += dt * 0.25; rings.forEach((r, i) => { r.rotation.z += dt * (0.2 + i * 0.15); }); globe.position.y = 1.45 + Math.sin(time) * 0.03; });

  // ---- robots
  const robots = [
    robot(mats, { visor: 0x8fe3f0 }), robot(mats, { visor: 0xa8e6cf, scale: 0.85 }), robot(mats, { visor: 0xf2c7d6, scale: 1.05 }),
  ];
  const spots = [[5.4, -20.3, 0.5], [10.6, -19.4, -0.6], [10.4, -15.0, -2.3]];
  robots.forEach((rb, i) => {
    const [x, z, ry] = spots[i]; rb.group.position.set(x, 0, z); rb.group.rotation.y = ry; g.add(rb.group);
    collision.addRect(x, z, 0.7, 0.7);
    world.animate('room-2046', (dt, time) => rb.update(time + i * 1.7));
  });

  // ---- floating spatial interfaces (imagined)
  const panels = [
    ['2046 ?', 'Interfaces spatiales', ['Écrans flottants, voix et gestes :', 'l’ordinateur devient un espace.']],
    ['Robotique', 'Robots d’assistance', ['Missions dangereuses, soins,', 'vie quotidienne.']],
    ['Scénario imaginé', 'Rien n’est écrit d’avance', ['Ce futur dépend de ce que', 'nous construisons aujourd’hui.']],
  ];
  panels.forEach(([year, title, lines], i) => {
    const tex = canvasTex(1024, 600, (x, W, H) => holoCard(x, W, H, year, title, lines));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.7), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.88, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    m.position.set(5.6 + i * 2.4, 2.1, -21.1); g.add(m);
    world.animate('room-2046', (dt, time) => { m.position.y = 2.1 + Math.sin(time * 0.8 + i) * 0.04; });
  });

  // ---- Horizon 46 station (hook for the Room III challenge — not designed yet)
  const st = new THREE.Group(); st.position.set(R.x1 - 0.5, 0, -16.6); st.rotation.y = -Math.PI / 2; g.add(st);
  st.add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.0, 0.45), mats.shellWhite)).position.y = 0.5;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.5), new THREE.MeshBasicMaterial({ map: canvasTex(1024, 600, (x, W, H) => holoCard(x, W, H, 'Horizon 46', 'Station en veille', ['Le défi de la salle III', 'sera bientôt disponible.'])), transparent: true, opacity: 0.92, toneMapped: false, side: THREE.DoubleSide }));
  scr.position.set(0, 1.45, 0.05); scr.rotation.x = -0.1; st.add(scr);
  collision.addRect(R.x1 - 0.5, -16.6, 0.5, 0.95);
  world.interactions.register({
    id: 'station:2046', room: 'room-2046', kind: 'computer', object: st, range: 2.4,
    prompt: () => ({ action: getLanguage() === 'en' ? 'Examine' : 'Examiner', name: 'Horizon 46' }),
    action: () => world.game.hud.toast(getLanguage() === 'en' ? 'Horizon 46 is on standby: the Room III challenge is coming soon.' : 'Horizon 46 est en veille : le défi de la salle III arrive bientôt.', { iconName: 'hourglass', duration: 4200 }),
    describe2D: () => ({ name: 'Horizon 46', status: getLanguage() === 'en' ? 'standby' : 'en veille' }),
  });

  // ---- light
  const fill = new THREE.PointLight(0xe6f4ff, 6, 12, 1.4); fill.position.set(8, 3.2, -17.5); g.add(fill);
  const holoL = new THREE.PointLight(0x8fe3f0, 2.4, 5, 2); holoL.position.set(TX, 1.6, TZ); g.add(holoL);
  const vest = new THREE.PointLight(0xdfe6ee, 1.6, 4, 2); vest.position.set(2.8, 2.4, -14.3); g.add(vest);
  world._dust(g, new THREE.Box3(new THREE.Vector3(4.4, 0.3, -21.2), new THREE.Vector3(11.6, 3.2, -13.6)), world.quality === 'high' ? 90 : 40);

  g.add(sb.build('wing2046-static'));
  world.doors.build('room-2046', g);
  world.root.add(g);
  world.rooms['room-2046'] = g;
  return g;
}

/** Procedural assistive robot: hovering torso, ring "waist", articulated arms and a light visor. */
function robot(mats, { visor = 0x8fe3f0, scale = 1 } = {}) {
  const group = new THREE.Group(); group.scale.setScalar(scale);
  const body = new THREE.Group(); group.add(body);
  const white = mats.shellWhite, dark = mats.metalDark;
  body.add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.1, 24), dark)).position.y = 0.06; // hover base
  const glow = new THREE.Mesh(new THREE.CircleGeometry(0.2, 24), new THREE.MeshBasicMaterial({ color: visor, transparent: true, opacity: 0.5 })); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.005; group.add(glow);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.55, 6, 20), white); torso.position.y = 0.95; body.add(torso);
  const waist = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 8, 32), dark); waist.rotation.x = Math.PI / 2; waist.position.y = 0.66; body.add(waist);
  body.add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.45, 12), dark)).position.y = 0.38;
  const head = new THREE.Group(); head.position.y = 1.5; body.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), white));
  const vis = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.16, 4, 12), new THREE.MeshBasicMaterial({ color: visor })); vis.rotation.z = Math.PI / 2; vis.position.set(0, 0.01, 0.14); head.add(vis);
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.27, 1.18, 0); body.add(sh);
    sh.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), dark));
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.28, 4, 10), white); upper.position.y = -0.2; sh.add(upper);
    const fore = new THREE.Group(); fore.position.y = -0.38; sh.add(fore);
    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.24, 4, 10), white); lower.position.y = -0.15; fore.add(lower);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), dark); hand.position.y = -0.32; fore.add(hand);
    arms.push({ sh, fore, s });
  }
  group.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return {
    group,
    update(t) {
      body.position.y = 0.06 + Math.sin(t * 1.4) * 0.025;
      head.rotation.y = Math.sin(t * 0.45) * 0.6; head.rotation.x = Math.sin(t * 0.7) * 0.08;
      for (const a of arms) { a.sh.rotation.x = -0.25 + Math.sin(t * 0.9 + a.s) * 0.18; a.fore.rotation.x = -0.5 + Math.sin(t * 1.1 + a.s) * 0.2; }
    },
  };
}

function holoCard(x, W, H, year, title, lines) {
  x.clearRect(0, 0, W, H);
  const gr = x.createLinearGradient(0, 0, W, H); gr.addColorStop(0, 'rgba(20,60,80,0.55)'); gr.addColorStop(1, 'rgba(60,40,110,0.45)');
  x.fillStyle = gr; x.fillRect(0, 0, W, H);
  x.strokeStyle = 'rgba(191,234,242,0.8)'; x.lineWidth = 4; x.strokeRect(14, 14, W - 28, H - 28);
  x.fillStyle = '#bfeaf2'; x.font = '600 48px Inter, "Segoe UI", Arial, sans-serif'; x.fillText(year, 60, 110);
  x.fillStyle = '#ffffff'; x.font = '600 62px Inter, "Segoe UI", Arial, sans-serif'; x.fillText(title, 60, 200);
  x.fillStyle = '#d6e6f0'; x.font = '40px Inter, "Segoe UI", Arial, sans-serif';
  lines.forEach((l, i) => x.fillText(l, 60, 300 + i * 60));
  x.fillStyle = 'rgba(191,234,242,0.7)'; x.font = '28px Inter, Arial, sans-serif'; x.fillText('Musée des Souvenirs du Futur — scénario imaginé', 60, H - 50);
}
