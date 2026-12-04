import * as THREE from 'three';
import { StaticBuilder } from './StaticBuilder.js';
import { buildRoomShell, buildDoorSurround } from './Architecture.js';
import { DOORS } from '../data/doors.js';
import { ensureModernMaterials } from '../assets/materials.js';
import { plaque, displayCabinet, officeChair } from '../objects/Furniture.js';
import { paperSheet } from '../objects/Props.js';
import {
  modernDesk, modernWorkstation, router, rj45Plug, Cable, wallSocket, modernTerminal, modernCabinet, modernKey,
  metalShelf, storageCase, ledStrip, exhibitScreen, modernPendant, headphones, tumbler, smartphone, mapSketch, acousticPanels,
} from '../objects/ModernProps.js';
import { place, placeStatic } from './World.js';

const openingsFor = (room, wall) => DOORS.filter((d) => d.room === room && (d.wall || 'n') === wall).map((d) => ({
  c: d.wall === 'e' || d.wall === 'w' ? d.position[2] : d.position[0], w: d.width, h: d.height,
}));

/** Room footprint (also used by World.roomAt and the map builder). */
export const ROOM_2026 = { x0: -12, x1: -4, z0: -21.5, z1: -13.3, h: 3.3 };

/**
 * Room II — 2026: a modern AI research lab installed inside the museum.
 * Same stone shell as the rest of the building (continuity), with a polished
 * concrete floor, acoustic panels, metal shelving, restrained teal/violet LED
 * accents and a warm pendant over the desk (reference: room_2026.png).
 */
export function buildWing2026(world) {
  const { collision } = world;
  const mats = ensureModernMaterials(world.mats);
  const g = new THREE.Group(); g.name = 'room:room-2026';
  const sb = new StaticBuilder();
  const R = ROOM_2026;

  // ---- vestibule behind the left door of the Hall of Time (transition stone → lab)
  buildRoomShell(sb, collision, mats, {
    x0: -4, x1: -1.68, z0: -15.3, z1: -13.3, h: 2.8, wainscot: 0, cornice: false,
    floorMat: mats.concrete, ceilingMat: mats.plasterCool, wallMat: mats.stone, wallUV: 2.6,
    walls: { s: { faceOnly: true, openings: [{ c: -2.3, w: 1.15, h: 2.45 }] }, w: { none: true } },
  });
  const sign = plaque(mats, ['SALLE II — 2026', 'Laboratoire de recherche en IA'], { w: 0.74, h: 0.24, bg: '#1d2126', fg: '#cfd8de', font: '30px Inter, "Segoe UI", Arial, sans-serif' });
  sign.position.set(-1.69, 1.62, -14.4); sign.rotation.y = -Math.PI / 2; g.add(sign);

  // ---- main room
  buildRoomShell(sb, collision, mats, {
    ...R, wainscot: 0, cornice: false,
    floorMat: mats.concrete, floorUV: 3, ceilingMat: mats.plasterCool, wallMat: mats.stone, wallUV: 2.6,
    walls: {
      e: { openings: [{ c: -14.3, w: 1.4, h: 2.5 }] },
      w: { openings: openingsFor('room-2026', 'w') },
    },
  });
  const mapDoor = DOORS.find((d) => d.id === 'map');
  buildDoorSurround(sb, mats, { x: mapDoor.position[2], z: R.x0, w: mapDoor.width, h: mapDoor.height, inward: 1, axis: 'z', style: 'stone' });
  // skirting + ceiling cove in dark metal (modern fit-out inside the old shell)
  sb.box(mats.metalDark, R.x1 - R.x0, 0.08, 0.02, (R.x0 + R.x1) / 2, 0.04, R.z0 + 0.01);
  sb.box(mats.metalDark, 0.02, 0.08, R.z1 - R.z0, R.x1 - 0.01, 0.04, (R.z0 + R.z1) / 2);

  // ---- desk wall (north): acoustic panels, desk, workstation, pendant
  const DX = -8.4, DZ = -21.0;
  const panels = acousticPanels(mats, { cols: 3, rows: 2, size: 0.6 }); placeStatic(sb, g, panels, DX, 1.05, R.z0 + 0.005);
  const desk = modernDesk(mats, { w: 1.9, d: 0.8 }); placeStatic(sb, g, desk, DX, 0, DZ);
  collision.addRect(DX, DZ, 1.95, 0.85);
  const ws = modernWorkstation(mats);
  ws.group.position.set(DX + 0.05, 0.75, DZ + 0.05); g.add(ws.group);
  const pend = modernPendant(mats, 0.9); pend.position.set(DX, 2.35, DZ + 0.15); g.add(pend);
  const spot = new THREE.SpotLight(0xffd9b0, 16, 5.5, 0.75, 0.6, 1.6);
  spot.position.set(DX, 2.25, DZ + 0.15); spot.target.position.set(DX, 0.75, DZ + 0.2); g.add(spot, spot.target);
  if (world.shadows) { spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0005; }

  // desk props
  const hp = headphones(mats); placeStatic(sb, g, hp, DX - 0.62, 0.75, DZ + 0.12, 0.3);
  placeStatic(sb, g, tumbler(mats), DX + 0.78, 0.75, DZ - 0.12);
  const phone = smartphone(mats); placeStatic(sb, g, phone, DX + 0.62, 0.75, DZ + 0.26, -0.35);
  for (const [x, z, r, s] of [[DX - 0.72, DZ - 0.12, 0.15, 71], [DX - 0.66, DZ - 0.08, -0.1, 72]]) {
    const p = paperSheet(mats, { seed: s, lines: ['', '— — — — —', '— — — —', '— — — — — —'], tint: '#e4e2da' }); p.position.set(x, 0.752, z); p.rotation.y = r; g.add(p);
  }
  const sketch = mapSketch(mats); sketch.position.set(DX - 0.32, 0.753, DZ + 0.3); sketch.rotation.y = 0.12; g.add(sketch);
  world._doc('room-2026', 'map-sketch', sketch, 2.0);
  const chair = officeChair(mats); placeStatic(sb, g, chair, DX + 0.1, 0, DZ + 0.95, Math.PI - 0.2);
  collision.addRect(DX + 0.1, DZ + 0.95, 0.55, 0.55);

  // notes on the wall either side of the acoustic panels
  const netNote = paperSheet(mats, { lines: ['', 'RÉSEAU', '', '— — — — —', '— — — —', '— — — — —'], seed: 81, tint: '#ecebe4', upright: true });
  netNote.position.set(DX - 1.55, 1.5, R.z0 + 0.012); g.add(netNote);
  world._doc('room-2026', 'network-note', netNote);
  const diagNote = paperSheet(mats, { lines: ['', 'DIAGNOSTIC', '', '— — — — —', '— — — — — —', '— — —'], seed: 82, tint: '#dcd6c4', upright: true });
  diagNote.position.set(DX + 1.25, 1.52, R.z0 + 0.012); diagNote.rotation.z = -0.04; g.add(diagNote);
  world._doc('room-2026', 'diag-note', diagNote);

  // ---- wrong port: telephone wall socket under the network note
  const sock = wallSocket(mats, 'TÉL / RJ11'); sock.position.set(DX - 1.55, 0.35, R.z0 + 0.001); g.add(sock);

  // ---- shelving + router (north-east)
  const SX = -5.35, SZ = -21.22;
  const shelf = metalShelf(mats, { w: 1.4, h: 1.9, d: 0.42 }); placeStatic(sb, g, shelf, SX, 0, SZ);
  collision.addRect(SX, SZ, 1.45, 0.46);
  for (const [x, y, w] of [[-0.35, 1.84, 0.5], [0.3, 1.84, 0.44], [0.35, 1.273, 0.4], [-0.4, 0.14, 0.5], [0.25, 0.14, 0.42]]) {
    placeStatic(sb, g, storageCase(mats, { w, h: 0.22 + (x > 0 ? 0.04 : 0) }), SX + x, y, SZ - 0.02);
  }
  const rt = router(mats);
  rt.group.position.set(SX - 0.3, 0.707, SZ + 0.05); g.add(rt.group);
  world.animate('room-2026', (dt) => rt.update(dt));

  // ---- Ethernet cable from the tower's network card; loose end on the floor
  const plug = rj45Plug(mats);
  g.add(plug);
  const cable = new Cable(mats);
  g.add(cable.mesh);
  const nicWorld = () => { ws.group.updateMatrixWorld(true); return ws.nicAnchor.getWorldPosition(new THREE.Vector3()); };
  const portWorld = () => { rt.group.updateMatrixWorld(true); return rt.portAnchor.getWorldPosition(new THREE.Vector3()); };
  const loose = new THREE.Vector3(DX + 1.25, 0.012, DZ + 0.75);
  const layout = (mode) => { // 'loose' | 'held' | 'connected'
    const a = nicWorld();
    if (mode === 'connected') {
      const b = portWorld();
      cable.set([a, new THREE.Vector3(a.x, 0.02, a.z - 0.02), new THREE.Vector3((a.x + b.x) / 2, 0.015, a.z + 0.05), new THREE.Vector3(b.x - 0.05, 0.02, b.z + 0.25), new THREE.Vector3(b.x - 0.02, b.y - 0.25, b.z + 0.12), new THREE.Vector3(b.x, b.y, b.z + 0.04), b.clone().add(new THREE.Vector3(0, 0, -0.01))]);
      plug.position.copy(b).add(new THREE.Vector3(0, 0, 0.012)); plug.rotation.set(0, Math.PI, 0); plug.visible = true;
    } else if (mode === 'held') {
      cable.set([a, new THREE.Vector3(a.x, 0.02, a.z), new THREE.Vector3(a.x + 0.3, 0.015, a.z + 0.4), new THREE.Vector3(a.x + 0.4, 0.015, a.z + 0.55)]);
      plug.visible = false;
    } else {
      cable.set([a, new THREE.Vector3(a.x, 0.02, a.z), new THREE.Vector3(a.x + 0.25, 0.015, a.z + 0.35), new THREE.Vector3(loose.x - 0.35, 0.015, loose.z - 0.15), new THREE.Vector3(loose.x - 0.1, 0.012, loose.z), loose]);
      plug.position.copy(loose).add(new THREE.Vector3(0.012, 0.004, 0)); plug.rotation.set(0, Math.PI / 2, 0); plug.visible = true;
    }
  };
  layout('loose');

  // ---- west wall: access terminal above the steel locker, next to the map door
  const CZ = -20.35;
  const cab = modernCabinet(mats);
  cab.group.position.set(R.x0 + 0.24, 0, CZ); cab.group.rotation.y = Math.PI / 2; g.add(cab.group);
  collision.addRect(R.x0 + 0.24, CZ, 0.48, 0.66);
  const term = modernTerminal(mats);
  term.group.position.set(R.x0 + 0.002, 1.5, CZ); term.group.rotation.y = Math.PI / 2; g.add(term.group);
  const key = modernKey(mats);
  key.position.copy(cab.keyAnchor.position); key.rotation.y = 0.4; cab.group.add(key);
  const keypad = modernTerminal(mats); // decorative status panel beside the map door
  keypad.group.scale.setScalar(0.7); keypad.group.position.set(R.x0 + 0.002, 1.35, mapDoor.position[2] + 0.95); keypad.group.rotation.y = Math.PI / 2; g.add(keypad.group);
  keypad.setStatus('locked', 'Clé physique requise');

  // ---- east wall: exhibit vitrine (smartphone generations + an AI accelerator board)
  const gpu = new THREE.Group();
  gpu.add(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.012, 0.11), new THREE.MeshStandardMaterial({ color: 0x1c3a2a, roughness: 0.6 })));
  gpu.add(place(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.035, 0.1), mats.metalDark), 0, 0.024, 0));
  const vitItems = [place(smartphone(mats, { lit: true }), -0.32, 0, 0, 0.2), place(smartphone(mats), -0.16, 0, 0, -0.1), place(gpu, 0.18, 0, 0, 0.1)];
  const vit = displayCabinet(mats, { w: 1.1, d: 0.5, baseH: 0.85, caseH: 0.3, items: vitItems });
  placeStatic(sb, g, vit, R.x1 - 0.3, 0, -18.6, -Math.PI / 2);
  collision.addRect(R.x1 - 0.3, -18.6, 0.55, 1.15);
  const vitLabel = plaque(mats, ['2007 → 2026', 'Du smartphone aux puces d’IA'], { w: 0.42, h: 0.12, bg: '#1d2126', fg: '#cfd8de', font: '30px Inter, Arial, sans-serif' });
  vitLabel.position.set(R.x1 - 0.02, 1.45, -18.6); vitLabel.rotation.y = -Math.PI / 2; g.add(vitLabel);
  world._doc('room-2026', 'exhibit-devices', vitLabel, 2.4);

  // ---- south wall: two AI exhibit screens (factual, dated)
  const scr1 = exhibitScreen(mats, (x, W, H) => drawExhibit(x, W, H, '2017', 'L’architecture « Transformer »', ['Publication « Attention Is All You Need »', '(Vaswani et al., 2017) : la base des grands', 'modèles de langage actuels.']), { w: 1.0, h: 0.6 });
  scr1.position.set(-9.6, 1.6, R.z1 - 0.02); scr1.rotation.y = Math.PI; g.add(scr1);
  world._doc('room-2026', 'exhibit-transformer', scr1, 2.6);
  const scr2 = exhibitScreen(mats, (x, W, H) => drawExhibit(x, W, H, '2022 – 2023', 'Les assistants conversationnels', ['ChatGPT (nov. 2022), Claude (mars 2023),', 'Gemini (déc. 2023) : l’IA générative', 'entre dans le quotidien.']), { w: 1.0, h: 0.6 });
  scr2.position.set(-7.4, 1.6, R.z1 - 0.02); scr2.rotation.y = Math.PI; g.add(scr2);
  world._doc('room-2026', 'exhibit-assistants', scr2, 2.6);

  // ---- restrained LED accents (cove lines), ceiling light bars
  const y = R.h - 0.06;
  g.add(place(ledStrip(mats.ledTeal, R.x1 - R.x0 - 0.2), (R.x0 + R.x1) / 2, y, R.z0 + 0.03));
  g.add(place(ledStrip(mats.ledTeal, R.z1 - R.z0 - 0.2, { axis: 'z' }), R.x0 + 0.03, y, (R.z0 + R.z1) / 2));
  g.add(place(ledStrip(mats.ledViolet, R.z1 - R.z0 - 0.2, { axis: 'z' }), R.x1 - 0.03, y, (R.z0 + R.z1) / 2));
  for (const z of [-19.6, -15.8]) g.add(place(new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.03, 0.08), mats.ledWarm), -8, R.h - 0.015, z));

  // lights: pendant spot (above), cool fill, faint teal bounce near the shelf
  const fill = new THREE.PointLight(0xc8d4e4, 4.5, 11, 1.6); fill.position.set(-8, 2.9, -17.5); g.add(fill);
  const teal = new THREE.PointLight(0x6fd7e0, 1.6, 5, 2); teal.position.set(-5.4, 2.6, -20.6); g.add(teal);
  const vio = new THREE.PointLight(0x9a86d8, 1.0, 4, 2); vio.position.set(-4.4, 2.8, -15.5); g.add(vio);
  const vest = new THREE.PointLight(0xdfe6ee, 1.6, 4, 2); vest.position.set(-2.8, 2.4, -14.3); g.add(vest);
  world._dust(g, new THREE.Box3(new THREE.Vector3(-11.6, 0.3, -21.2), new THREE.Vector3(-4.4, 2.9, -13.6)), world.quality === 'high' ? 120 : 50);

  g.add(sb.build('wing2026-static'));
  world.doors.build('room-2026', g);
  world.root.add(g);
  world.rooms['room-2026'] = g;
  const keypadStatus = (st) => keypad.setStatus(st === 'unlocked' ? 'unlocked' : 'locked', st === 'unlocked' ? 'Clé de cartographie détectée' : 'Clé physique requise');
  world.mission2026 = { ws, router: rt, plug, cable, layout, socket: sock, cabinet: cab, terminal: term, key, netNote, diagNote, portWorld, nicWorld, keypadStatus };
  return g;
}

function drawExhibit(x, W, H, year, title, lines) {
  const gr = x.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#11161c'); gr.addColorStop(1, '#1b2129');
  x.fillStyle = gr; x.fillRect(0, 0, W, H);
  x.strokeStyle = 'rgba(143,216,230,0.25)'; x.lineWidth = 2; x.strokeRect(24, 24, W - 48, H - 48);
  x.fillStyle = '#8fd8e6'; x.font = '600 44px Inter, "Segoe UI", Arial, sans-serif'; x.fillText(year, 60, 110);
  x.fillStyle = '#e9eef2'; x.font = '600 52px Inter, "Segoe UI", Arial, sans-serif'; x.fillText(title, 60, 190);
  x.fillStyle = '#a8b3bf'; x.font = '34px Inter, "Segoe UI", Arial, sans-serif';
  lines.forEach((l, i) => x.fillText(l, 60, 270 + i * 50));
  // small network-graph motif
  x.strokeStyle = 'rgba(143,216,230,0.35)'; x.fillStyle = 'rgba(143,216,230,0.7)';
  const pts = [[820, 130], [900, 90], [930, 170], [860, 210], [960, 250]];
  for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4], [3, 4]]) { x.beginPath(); x.moveTo(...pts[a]); x.lineTo(...pts[b]); x.stroke(); }
  for (const [px, py] of pts) { x.beginPath(); x.arc(px, py, 6, 0, Math.PI * 2); x.fill(); }
  x.fillStyle = '#5e6a77'; x.font = '24px Inter, Arial, sans-serif'; x.fillText('Musée des Souvenirs du Futur — Salle II', 60, H - 50);
}
