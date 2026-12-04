import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { textureLibrary, mulberry32 } from '../assets/textures.js';
import { boxMesh } from './Furniture.js';

/**
 * Room 01 (2006) mission props, built procedurally to match the museum's
 * aged look: the archivist's wall note, the restoration terminal (a 2006
 * access-control box), the secure wooden locker and the antique key.
 */

const shadow = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };

// ------------------------------------------------------------------ wall note
/** Handwritten, weathered note taped and pinned to a wall. Faces +Z. */
export function wallNote(mats, { w = 0.24, h = 0.32, seed = 14 } = {}) {
  const W = 384, H = Math.round(W * h / w);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const rng = mulberry32(seed);
  // torn, irregular outline (clip), then aged paper fill
  ctx.beginPath();
  const pts = [];
  const edge = (x0, y0, x1, y1, n, amp) => { for (let i = 0; i <= n; i++) { const k = i / n; pts.push([x0 + (x1 - x0) * k + (rng() - 0.5) * amp * (y0 === y1 ? 0 : 1), y0 + (y1 - y0) * k + (rng() - 0.5) * amp * (x0 === x1 ? 0 : 1)]); } };
  edge(6, 8, W - 8, 5, 18, 7); edge(W - 5, 6, W - 9, H - 10, 22, 6); edge(W - 8, H - 6, 9, H - 12, 18, 12); edge(5, H - 8, 8, 9, 22, 6);
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath(); ctx.save(); ctx.clip();
  const paper = textureLibrary.raw('paper');
  if (paper) ctx.drawImage(paper.canvas, 0, 0, W, H); else { ctx.fillStyle = '#cbbd98'; ctx.fillRect(0, 0, W, H); }
  ctx.fillStyle = 'rgba(160,130,80,0.18)'; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 26; i++) { ctx.fillStyle = `rgba(110,72,30,${rng() * 0.09})`; ctx.beginPath(); ctx.arc(rng() * W, rng() * H, 3 + rng() * 22, 0, 7); ctx.fill(); }
  ctx.strokeStyle = 'rgba(110,72,30,0.2)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(W * 0.72, H * 0.8, 40, 0.4, 5.6); ctx.stroke();
  const g = ctx.createRadialGradient(W / 2, H / 2, W * 0.3, W / 2, H / 2, W * 0.8);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(80,50,20,0.5)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // fold line
  ctx.strokeStyle = 'rgba(60,40,20,0.22)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, H * 0.48); ctx.lineTo(W, H * 0.5); ctx.stroke();
  // handwriting (preview — the full text is read in the inspector)
  ctx.fillStyle = '#2a2a48'; ctx.font = '600 25px "Caveat", cursive';
  const lines = ['14 mars 2006', '', 'Quelqu’un a modifié nos', 'archives numériques.', 'J’ai laissé quelques', 'informations sur mon', 'ordinateur…', '', 'Ne vous fiez pas', 'uniquement à ce que', 'vous voyez.'];
  lines.forEach((l, i) => { ctx.save(); ctx.translate(30, 52 + i * 38); ctx.rotate(-0.02 + (rng() - 0.5) * 0.015); ctx.fillText(l, 0, 0); ctx.restore(); });
  ctx.font = '600 22px "Caveat", cursive'; ctx.fillText('— L’archiviste', W - 170, H - 34);
  ctx.restore();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;

  const geo = new THREE.PlaneGeometry(w, h, 6, 8);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / w, y = p.getY(i) / h;
    p.setZ(i, 0.006 * (Math.max(0, -y) * 2) * (0.5 + x) + (rng() - 0.5) * 0.001); // lower corner lifts off the wall
  }
  geo.computeVertexNormals();
  const sheet = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, alphaTest: 0.5, transparent: false, side: THREE.DoubleSide }));
  // tex alpha comes from the clipped canvas
  sheet.material.map.premultiplyAlpha = false;
  sheet.receiveShadow = true;
  sheet.position.z = 0.004;
  const group = new THREE.Group();
  group.add(sheet);
  // yellowed tape strips on the top corners + one pin
  const tapeMat = new THREE.MeshStandardMaterial({ color: 0xd8c890, roughness: 0.6, transparent: true, opacity: 0.72 });
  for (const [x, rz] of [[-w / 2 + 0.018, 0.65], [w / 2 - 0.02, -0.7]]) {
    const tape = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.018), tapeMat);
    tape.position.set(x, h / 2 - 0.012, 0.0065); tape.rotation.z = rz; group.add(tape);
  }
  const pinHead = new THREE.Mesh(new THREE.SphereGeometry(0.007, 10, 8), new THREE.MeshStandardMaterial({ color: 0x8a2a20, roughness: 0.4 }));
  pinHead.position.set(0.004, -h / 2 + 0.03, 0.01); group.add(pinHead);
  return group;
}

// ------------------------------------------------------------------ terminal
const TERM_W = 256, TERM_H = 144;

function drawTerminalScreen(ctx, status, lines) {
  ctx.fillStyle = '#0d0f0a'; ctx.fillRect(0, 0, TERM_W, TERM_H);
  const col = status === 'unlocked' ? '#8fe08a' : status === 'error' ? '#e8a060' : '#d9b860';
  ctx.fillStyle = col; ctx.font = 'bold 15px "VT323", monospace';
  (lines || [
    'TERMINAL DE RESTAURATION',
    'ARCHIVE : 2006',
    status === 'unlocked' ? 'STATUT : DEVERROUILLEE' : 'STATUT : VERROUILLEE',
    status === 'unlocked' ? '> CASIER OUVERT' : status === 'error' ? '> CODE INCORRECT' : '> CODE : ________',
  ]).forEach((l, i) => ctx.fillText(l, 10, 26 + i * 30));
  // scanlines + glass vignette
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; for (let y = 0; y < TERM_H; y += 3) ctx.fillRect(0, y, TERM_W, 1);
  const g = ctx.createRadialGradient(TERM_W / 2, TERM_H / 2, 40, TERM_W / 2, TERM_H / 2, 160);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, TERM_W, TERM_H);
}

/**
 * Wall-mounted restoration terminal: painted steel box, small monochrome
 * LCD, 12-key keypad, status LED and an engraved plate. Faces +Z.
 */
export function restorationTerminal(mats) {
  const group = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color: 0x4a4d45, metalness: 0.45, roughness: 0.62, map: textureLibrary.get('iron')?.map || null });
  const W = 0.26, H = 0.36, D = 0.085;
  const box = shadow(new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 3, 0.012), paint));
  box.position.z = D / 2; group.add(box);
  // screen bezel + LCD
  const bezel = shadow(new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.12, 0.012, 2, 0.006), new THREE.MeshStandardMaterial({ color: 0x1b1c19, roughness: 0.5 })));
  bezel.position.set(0, 0.095, D + 0.002); group.add(bezel);
  const c = document.createElement('canvas'); c.width = TERM_W; c.height = TERM_H;
  const ctx = c.getContext('2d');
  drawTerminalScreen(ctx, 'locked');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const screenMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.85, roughness: 0.25, metalness: 0 });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.0956), screenMat);
  screen.position.set(0, 0.095, D + 0.0085); group.add(screen);
  // keypad
  const keyMat = new THREE.MeshStandardMaterial({ color: 0x2a2b28, roughness: 0.55 });
  const keyGeo = new RoundedBoxGeometry(0.036, 0.024, 0.012, 2, 0.004);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) {
    const b = new THREE.Mesh(keyGeo, keyMat); b.position.set(-0.048 + k * 0.048, -0.01 - r * 0.032, D + 0.004); group.add(b);
  }
  const okBtn = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.024, 0.012, 2, 0.004), new THREE.MeshStandardMaterial({ color: 0x3e5a35, roughness: 0.55 }));
  okBtn.position.set(0.0, -0.145, D + 0.004); group.add(okBtn);
  // status LED
  const ledMat = new THREE.MeshStandardMaterial({ color: 0x300000, emissive: 0xff2a10, emissiveIntensity: 1.6 });
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.006, 10, 8), ledMat);
  led.position.set(0.105, 0.16, D + 0.002); group.add(led);
  // engraved brass plate
  const plateC = document.createElement('canvas'); plateC.width = 256; plateC.height = 40;
  const pc = plateC.getContext('2d');
  pc.fillStyle = '#9c8456'; pc.fillRect(0, 0, 256, 40);
  pc.fillStyle = 'rgba(40,28,10,0.85)'; pc.font = '600 19px "Cormorant Garamond", serif'; pc.textAlign = 'center';
  pc.fillText('TERMINAL DE RESTAURATION', 128, 27);
  const plateTex = new THREE.CanvasTexture(plateC); plateTex.colorSpace = THREE.SRGBColorSpace;
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.031), new THREE.MeshStandardMaterial({ map: plateTex, metalness: 0.55, roughness: 0.45 }));
  plate.position.set(0, -0.2, 0.004); group.add(plate);
  // mounting screws
  const screwMat = mats.iron;
  for (const [x, y] of [[-0.115, 0.165], [0.115, 0.165], [-0.115, -0.165], [0.115, -0.165]]) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.004, 8), screwMat); s.rotation.x = Math.PI / 2; s.position.set(x, y, D + 0.001); group.add(s);
  }

  const setStatus = (status, lines) => {
    drawTerminalScreen(ctx, status, lines);
    tex.needsUpdate = true;
    ledMat.emissive.setHex(status === 'unlocked' ? 0x30ff40 : status === 'error' ? 0xff8a10 : 0xff2a10);
  };
  return { group, screen, setStatus, led };
}

/** Armoured cable from (a) to (b), sagging slightly. */
export function conduit(mats, a, b, sag = 0.06) {
  const mid = a.clone().lerp(b, 0.5); mid.z += sag;
  const curve = new THREE.CatmullRomCurve3([a, a.clone().lerp(mid, 0.5), mid, mid.clone().lerp(b, 0.5), b]);
  const m = shadow(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.0075, 8, false), new THREE.MeshStandardMaterial({ color: 0x2a2a28, roughness: 0.7, metalness: 0.2 })));
  return m;
}

// ------------------------------------------------------------------ secure locker
/**
 * Aged wooden security locker with a hinged door, an iron bolt lock driven by
 * the terminal, a shelf and a velvet cushion where the key rests. Faces +Z.
 */
export function securityCabinet(mats, { w = 0.7, h = 1.05, d = 0.45 } = {}) {
  const group = new THREE.Group();
  const wood = mats.doorWood || mats.wood;
  const t = 0.03;
  group.add(boxMesh(wood, w, t, d, 0, t / 2, 0, { uv: 1.4 }));             // bottom
  group.add(boxMesh(wood, w + 0.03, t, d + 0.02, 0, h - t / 2, 0.005, { uv: 1.4 })); // top (overhang)
  group.add(boxMesh(wood, t, h, d, -w / 2 + t / 2, h / 2, 0, { uv: 1.4 }));  // left
  group.add(boxMesh(wood, t, h, d, w / 2 - t / 2, h / 2, 0, { uv: 1.4 }));   // right
  group.add(boxMesh(wood, w, h, 0.015, 0, h / 2, -d / 2 + 0.008, { uv: 1.4 })); // back
  group.add(boxMesh(wood, w - 2 * t, 0.022, d - 0.04, 0, 0.56, -0.01, { uv: 1.4 })); // shelf
  group.add(boxMesh(mats.wood, w + 0.02, 0.06, d + 0.01, 0, 0.03, 0.002, { uv: 1.4 })); // plinth
  // dim interior so the key reads against it
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(w - 2 * t, h - 2 * t), new THREE.MeshStandardMaterial({ color: 0x2a1d14, roughness: 1 }));
  inner.position.set(0, h / 2, -d / 2 + 0.017); group.add(inner);
  // velvet cushion on the shelf
  const cushion = shadow(new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.03, 0.15, 3, 0.012), mats.fabric || new THREE.MeshStandardMaterial({ color: 0x5a1a1a, roughness: 1 })));
  cushion.position.set(0, 0.586, 0.02); group.add(cushion);
  const keyAnchor = new THREE.Object3D(); keyAnchor.position.set(0, 0.604, 0.02); group.add(keyAnchor);

  // door on a hinge at the left front edge (opens towards -X / +Z)
  const pivot = new THREE.Group(); pivot.position.set(-w / 2, 0, d / 2); group.add(pivot);
  const door = new THREE.Group(); door.position.set(w / 2, 0, 0.012); pivot.add(door);
  door.add(boxMesh(wood, w - 0.004, h - 0.07, 0.024, 0, h / 2 + 0.01, 0, { uv: 1.2 }));
  // raised frame
  const frame = mats.wood;
  door.add(boxMesh(frame, w - 0.06, 0.04, 0.012, 0, h - 0.07, 0.014));
  door.add(boxMesh(frame, w - 0.06, 0.04, 0.012, 0, 0.12, 0.014));
  door.add(boxMesh(frame, 0.04, h - 0.2, 0.012, -w / 2 + 0.05, h / 2 + 0.03, 0.014));
  door.add(boxMesh(frame, 0.04, h - 0.2, 0.012, w / 2 - 0.05, h / 2 + 0.03, 0.014));
  // ventilation slots (dark) — hint of a locker
  for (let i = 0; i < 4; i++) door.add(boxMesh(mats.black, 0.22, 0.008, 0.004, 0, h - 0.16 - i * 0.022, 0.014));
  // hinges
  for (const y of [0.2, h - 0.15]) { const hg = boxMesh(mats.iron, 0.025, 0.07, 0.02, -w / 2 + 0.01, y, 0.006); door.add(hg); }
  // iron lock plate + handle + bolt on the right
  const lockPlate = boxMesh(mats.iron, 0.07, 0.15, 0.01, w / 2 - 0.07, h * 0.55, 0.018); door.add(lockPlate);
  const handle = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.005, 6, 16, Math.PI), mats.brass || mats.iron));
  handle.position.set(w / 2 - 0.07, h * 0.55 - 0.035, 0.03); handle.rotation.set(0, 0, Math.PI); door.add(handle);
  const keyhole = new THREE.Mesh(new THREE.CircleGeometry(0.006, 10), mats.black); keyhole.position.set(w / 2 - 0.07, h * 0.55 + 0.03, 0.024); door.add(keyhole);
  // electric bolt box on the cabinet side (fixed), bolt slides into the door keeper
  const boltBox = boxMesh(mats.iron, 0.05, 0.11, 0.05, w / 2 + 0.028, h * 0.55, d / 2 - 0.02); group.add(boltBox);
  const bolt = boxMesh(mats.chain || mats.iron, 0.06, 0.022, 0.018, w / 2 - 0.005, h * 0.55, d / 2 + 0.03); group.add(bolt);
  const ledMat = new THREE.MeshStandardMaterial({ color: 0x300000, emissive: 0xff2a10, emissiveIntensity: 1.6 });
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.005, 8, 6), ledMat); led.position.set(w / 2 + 0.028, h * 0.55 + 0.04, d / 2 + 0.006); group.add(led);

  const setUnlocked = (k) => { // k: 0 locked → 1 unlocked (bolt retracted)
    bolt.position.x = w / 2 - 0.005 + k * 0.05;
    ledMat.emissive.setHex(k >= 1 ? 0x30ff40 : 0xff2a10);
  };
  return { group, pivot, door, bolt, keyAnchor, setUnlocked, size: { w, h, d } };
}

// ------------------------------------------------------------------ antique key
/** Wrought-iron key with a cardboard tag ("SALLE II"). Lies along +X. */
export function antiqueKey(mats, { tag = 'SALLE II' } = {}) {
  const group = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({ color: 0x6b6258, metalness: 0.75, roughness: 0.42, map: textureLibrary.get('iron')?.map || null });
  const bow = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.0048, 8, 24), iron));
  bow.rotation.x = Math.PI / 2; bow.position.x = -0.055; group.add(bow);
  const inner = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.003, 6, 16), iron));
  inner.rotation.x = Math.PI / 2; inner.position.x = -0.055; group.add(inner);
  const shaft = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.1, 10), iron));
  shaft.rotation.z = Math.PI / 2; shaft.position.x = 0.015; group.add(shaft);
  for (const x of [-0.028, -0.02]) { const r = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.004, 12), iron)); r.rotation.z = Math.PI / 2; r.position.x = x; group.add(r); }
  // bit
  const bit = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.004, 0.02), iron)); bit.position.set(0.052, 0, 0.012); group.add(bit);
  const notch = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.0042, 0.012), iron)); notch.position.set(0.058, 0, 0.026); group.add(notch);
  // tag on a string
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const x = c.getContext('2d'); x.fillStyle = '#c9b98e'; x.fillRect(0, 0, 128, 64);
  x.fillStyle = 'rgba(110,80,40,0.25)'; x.fillRect(0, 0, 128, 6);
  x.fillStyle = '#2a2a48'; x.font = '600 30px "Caveat", cursive'; x.textAlign = 'center'; x.fillText(tag, 64, 42);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const card = shadow(new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.025), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, side: THREE.DoubleSide })));
  card.rotation.x = -Math.PI / 2; card.rotation.z = 0.5; card.position.set(-0.1, 0.0005, 0.03); group.add(card);
  const string = new THREE.Mesh(new THREE.CylinderGeometry(0.0009, 0.0009, 0.04, 4), new THREE.MeshStandardMaterial({ color: 0x8a7a5a, roughness: 1 }));
  string.rotation.set(Math.PI / 2, 0, -0.9); string.position.set(-0.084, 0.001, 0.015); group.add(string);
  // generous invisible pick proxy (small objects are hard to aim at)
  const proxy = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  proxy.position.set(-0.02, 0.02, 0.01); group.add(proxy);
  group.userData.proxy = proxy;
  return group;
}
