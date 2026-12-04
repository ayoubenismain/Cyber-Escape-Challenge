import * as THREE from 'three';
import { StaticBuilder, worldUV } from './StaticBuilder.js';
import { buildRoomShell, buildDoorSurround, buildWindow } from './Architecture.js';
import { DOORS } from '../data/doors.js';
import { DOCUMENTS } from '../data/documents.js';
import { dustSprite, shaftTexture, labelTexture } from '../assets/textures.js';
import {
  displayCabinet, desk, officeChair, bench, plinth, bookshelf, filingCabinet, ladder,
  debrisPile, painting, plaque, crate, bakeGroup, boxMesh, sconce,
} from '../objects/Furniture.js';
import { bust, robedStatue, armillary, vase } from '../objects/Art.js';
import { emblemPanel, banner, ivy, globe, telescope, pendantLamp, drape } from '../objects/Decor.js';
import {
  paperSheet, paperStack, book, deskLamp, mug, stickyNote, crumpledPaper, trashBin, corkboard, pin,
  wallSheet, floppyDisk, cdSpindle, flipPhone, mp3Player, usbKey,
} from '../objects/Props.js';
import { wallNote, restorationTerminal, securityCabinet, antiqueKey, conduit } from '../objects/MissionProps.js';
import { createWorkstation } from '../objects/Computer.js';
import { t, tr } from '../i18n/index.js';
import { Ease } from '../core/Tween.js';

const openingsFor = (room, wall) => DOORS.filter((d) => d.room === room && (d.wall || 'n') === wall).map((d) => ({
  c: d.wall === 'e' || d.wall === 'w' ? d.position[2] : d.position[0], w: d.width, h: d.height,
}));

/**
 * Builds the playable museum wing. Rooms are separate groups so they can be
 * culled by the player's location; the 2006 wing is built lazily after the
 * menu is on screen.
 */
export class World {
  constructor(ctx) {
    Object.assign(this, ctx); // scene, mats, collision, interactions, doors, tweener, audio, quality, game
    this.rooms = {};
    this.animated = [];
    this.root = new THREE.Group();
    this.root.name = 'world';
    this.scene.add(this.root);
    this.shadows = this.quality === 'high';
  }

  // ---------------------------------------------------------------- lights
  buildLighting() {
    const s = this.scene;
    s.background = new THREE.Color(0x07070a);
    s.fog = new THREE.FogExp2(0x0d0c0b, 0.028);
    this.hemi = new THREE.HemisphereLight(0x8d97a8, 0x2a2118, 0.55);
    s.add(this.hemi);
    // cold daylight/moonlight through the west windows
    const moon = new THREE.DirectionalLight(0xaab8cc, 2.2);
    moon.position.set(-12, 11, 3);
    moon.target.position.set(0, 0, -4);
    s.add(moon, moon.target);
    if (this.shadows) {
      moon.castShadow = true;
      moon.shadow.mapSize.set(2048, 2048);
      const c = moon.shadow.camera;
      c.left = -18; c.right = 18; c.top = 16; c.bottom = -16; c.near = 1; c.far = 40;
      moon.shadow.bias = -0.0004; moon.shadow.normalBias = 0.03;
    }
    this.moon = moon;
  }

  // ---------------------------------------------------------------- hall
  buildHall() {
    const { mats, collision } = this;
    const g = new THREE.Group(); g.name = 'room:hall';
    const sb = new StaticBuilder();
    const H = 5.5;
    buildRoomShell(sb, collision, mats, {
      x0: -5, x1: 5, z0: 0, z1: 15, h: H, wainscot: 0, cornice: true, noCeiling: true,
      walls: {
        n: { openings: openingsFor('hall', 'n') },
        w: { openings: [{ c: 4.6, w: 1.4, h: 2.7, bottom: 2.1 }] },
      },
    });
    // barrel vault + lunettes
    const vaultMat = mats.ceiling.clone(); vaultMat.side = THREE.BackSide;
    const vault = new THREE.CylinderGeometry(5, 5, 15.6, 36, 1, true, Math.PI / 2, Math.PI);
    vault.rotateX(Math.PI / 2); worldUV(vault, 4); vault.translate(0, H, 7.5);
    sb.add(vault, vaultMat, { cast: false });
    for (const [z, ry] of [[0, 0], [15, Math.PI]]) {
      const lun = new THREE.CircleGeometry(5, 36, 0, Math.PI);
      sb.mesh(lun, mats.plaster, new THREE.Vector3(0, H, z), new THREE.Euler(0, ry, 0));
    }
    // transverse arches on pilasters
    for (const z of [2.4, 7.5, 12.6]) {
      const rib = new THREE.TorusGeometry(4.72, 0.2, 8, 40, Math.PI);
      sb.mesh(rib, mats.stone, new THREE.Vector3(0, H, z), new THREE.Euler(0, 0, 0), null, { cast: false });
      for (const sx of [-1, 1]) {
        sb.box(mats.stone, 0.55, H, 0.6, sx * 4.72, H / 2, z, { uv: 2.2 });
        sb.box(mats.stoneTrim, 0.7, 0.25, 0.75, sx * 4.72, H - 0.12, z, { uv: 1 });
        sb.box(mats.stoneTrim, 0.75, 0.35, 0.8, sx * 4.72, 0.17, z, { uv: 1 });
        collision.addRect(sx * 4.72, z, 0.6, 0.65, { tag: 'wall' });
      }
    }
    // entrance doorway: stone surround, segmental arch, carved emblem
    buildDoorSurround(sb, mats, { x: 0, z: 0, w: 2.1, h: 3.5, inward: 1, style: 'stone', pediment: true });
    const arch = new THREE.TorusGeometry(1.45, 0.13, 8, 32, Math.PI);
    sb.mesh(arch, mats.stoneTrim, new THREE.Vector3(0, 4.25, 0.12));
    const em = emblemPanel(mats, { w: 1.3, h: 0.95 }); em.position.set(0, 4.75, 0.06); g.add(em);
    // window: frame + arched head
    buildWindow(sb, mats, { x: -5, zc: 4.6, w: 1.4, bottom: 2.1, h: 2.7, inward: 1 });
    const warch = new THREE.TorusGeometry(0.72, 0.09, 6, 20, Math.PI);
    sb.mesh(warch, mats.stoneTrim, new THREE.Vector3(-4.96, 4.8, 4.6), new THREE.Euler(0, Math.PI / 2, 0));
    // carpet runner
    const carpet = new THREE.BoxGeometry(2.3, 0.014, 14.2);
    worldUV(carpet, 2.3, new THREE.Vector3(1.15, 0, 0)); carpet.translate(0, 0.007, 7.6);
    sb.add(carpet, mats.carpet, { cast: false });

    // pendant lamp above the door (key warm light of the menu composition)
    const lamp = pendantLamp(mats, 5.2);
    lamp.group.position.set(0, 5.0, 1.5); g.add(lamp.group);
    const spot = new THREE.SpotLight(0xffc68a, 70, 14, 0.62, 0.65, 1.7);
    spot.position.set(0, 4.88, 1.5); spot.target.position.set(0, 0, 3.2);
    if (this.shadows) { spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0006; spot.shadow.normalBias = 0.02; }
    g.add(spot, spot.target);
    this.hallSpot = spot;

    // left: vitrine with bust + drapery, globe, books
    const v1 = displayCabinet(mats, { w: 1.3, d: 0.7, baseH: 0.85, caseH: 0.95, items: [place(bust(mats), 0, 0, 0, 0.3)] });
    placeStatic(sb, g, v1, -3.75, 0, 6.2, Math.PI / 2);
    collision.addRect(-3.75, 6.2, 0.75, 1.35);
    const dr = drape(mats, { w: 0.8, h: 1.0 }); dr.position.set(-3.38, 0.48, 6.5); dr.rotation.y = Math.PI / 2; g.add(dr);
    const gl = globe(mats); placeStatic(sb, g, gl, -2.75, 0, 4.9, 0.4); collision.addRect(-2.75, 4.9, 0.5, 0.5);
    const books = new THREE.Group();
    for (let i = 0; i < 3; i++) { const b = book(mats, { color: [0x4a3526, 0x3b2f24, 0x553f2a][i], w: 0.3, h: 0.22, t: 0.06 }); b.position.y = i * 0.062; b.rotation.y = i * 0.3; books.add(b); }
    placeStatic(sb, g, books, -2.9, 0, 3.6, 0.2);
    const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 12), mats.paper);
    scroll.rotation.set(0, 0.6, Math.PI / 2); scroll.position.set(-2.4, 0.04, 3.4); sb.mesh(scroll.geometry, mats.paper, scroll.position, scroll.rotation);

    // right: vitrine with armillary sphere, telescope, banner
    const arm = armillary(mats); this.animated.push((dt) => { arm.userData.spin.rotation.y += dt * 0.05; });
    const v2 = displayCabinet(mats, { w: 1.2, d: 0.65, baseH: 0.9, caseH: 0.85, items: [arm] });
    v2.position.set(3.8, 0, 4.0); v2.rotation.y = -Math.PI / 2; g.add(v2); // kept dynamic: rotating exhibit
    collision.addRect(3.8, 4.0, 0.7, 1.25);
    const tel = telescope(mats); placeStatic(sb, g, tel, 2.85, 0, 6.3, -0.6); collision.addRect(2.85, 6.3, 0.55, 0.55);
    const ban = banner(mats, { w: 1.1, h: 2.5 }); ban.position.set(4.9, 3.5, 2.0); ban.rotation.y = -Math.PI / 2; g.add(ban);

    // walls: paintings between pilasters, ivy, debris, scattered papers
    const p1 = painting(mats, { w: 1.0, h: 1.3, kind: 'portrait', seed: 3 }); placeStatic(sb, g, p1, 4.95, 2.6, 10.0, -Math.PI / 2);
    const p2 = painting(mats, { w: 1.3, h: 0.95, kind: 'landscape', seed: 5 }); placeStatic(sb, g, p2, -4.95, 2.4, 10.0, Math.PI / 2);
    for (const [x, y, z, ry, w, h, seed] of [[-2.5, 3.1, 0.03, 0, 1.9, 3.6, 1], [2.7, 3.6, 0.03, 0, 1.6, 3.2, 2], [-4.97, 2.4, 7.2, Math.PI / 2, 1.5, 3.4, 3], [4.97, 1.6, 6.0, -Math.PI / 2, 1.2, 2.6, 4]]) {
      const iv = ivy(mats, { w, h, seed }); iv.position.set(x, y, z); iv.rotation.y = ry; g.add(iv);
    }
    placeStatic(sb, g, debrisPile(mats, { seed: 3 }), -4.0, 0, 1.0);
    placeStatic(sb, g, debrisPile(mats, { seed: 8, r: 0.5 }), 4.0, 0, 13.6);
    placeStatic(sb, g, debrisPile(mats, { seed: 11, r: 0.35, n: 9 }), 3.4, 0, 8.6);
    for (const [x, z, r, s] of [[1.9, 8.4, 0.4, 1], [-1.6, 11.2, 2.2, 2], [2.4, 12.3, -0.7, 3], [-0.9, 5.6, 1.1, 4]]) {
      const p = paperSheet(mats, { seed: s, curl: 0.02 }); p.position.set(x, 0.015, z); p.rotation.y = r; g.add(p);
    }

    // closure notice on a lectern near the door (interactable)
    const lect = new THREE.Group();
    lect.add(boxMesh(mats.wood, 0.06, 1.05, 0.06, 0, 0.52, 0));
    lect.add(boxMesh(mats.wood, 0.4, 0.04, 0.4, 0, 0.02, 0));
    const top = boxMesh(mats.wood, 0.5, 0.03, 0.38, 0, 1.08, 0); top.rotation.x = 0.45; lect.add(top);
    placeStatic(sb, g, lect, 1.9, 0, 2.8, -0.35);
    collision.addRect(1.9, 2.8, 0.45, 0.45);
    const notice = paperSheet(mats, { lines: ['', '  AVIS', '', '— — — — —', '— — — — — —', '— — — —'], seed: 21 });
    notice.position.set(1.9, 1.1, 2.81); notice.rotation.set(0, -0.35, 0); notice.children[0].rotation.x = -Math.PI / 2 + 0.45;
    g.add(notice);
    this._doc('hall', 'hall-notice', notice);

    // dust motes in the window beam & lamp cone
    this._dust(g, new THREE.Box3(new THREE.Vector3(-4.5, 0.2, 1), new THREE.Vector3(1.5, 5, 9)), this.quality === 'high' ? 420 : 160);
    this._shaft(g, new THREE.Vector3(-4.6, 3.4, 4.6), 2.2, 6.5, new THREE.Euler(0, Math.PI / 2, -0.95), 0.07);
    this._shaft(g, new THREE.Vector3(0, 2.6, 2.4), 2.2, 4.8, new THREE.Euler(0.22, 0, 0), 0.05);

    g.add(sb.build('hall-static'));
    this._hoistLights(g);
    this.doors.build('hall', g);
    this.root.add(g);
    this.rooms.hall = g;
  }

  // ---------------------------------------------------------------- central
  buildCentral() {
    const { mats, collision } = this;
    const g = new THREE.Group(); g.name = 'room:central';
    const sb = new StaticBuilder();
    const H = 7;
    buildRoomShell(sb, collision, mats, {
      x0: -5, x1: 5, z0: -13, z1: -0.3, h: H, wainscot: 0, beams: 3,
      walls: {
        s: { faceOnly: true, openings: [{ c: 0, w: 2.1, h: 3.5 }] },
        n: { openings: openingsFor('central', 'n') },
        w: { openings: [{ c: -4.2, w: 1.2, h: 1.9, bottom: 4.5 }, { c: -9.2, w: 1.2, h: 1.9, bottom: 4.5 }] },
        e: { openings: [{ c: -4.2, w: 1.2, h: 1.9, bottom: 4.5 }, { c: -9.2, w: 1.2, h: 1.9, bottom: 4.5 }] },
      },
    });
    for (const zc of [-4.2, -9.2]) {
      buildWindow(sb, mats, { x: -5, zc, w: 1.2, bottom: 4.5, h: 1.9, inward: 1 });
      buildWindow(sb, mats, { x: 5, zc, w: 1.2, bottom: 4.5, h: 1.9, inward: -1 });
    }
    // stone ledge band across the door wall (gallery level, like the reference)
    sb.box(mats.stoneTrim, 10, 0.26, 0.38, 0, 4.0, -13 + 0.19, { uv: 1.5 });
    sb.box(mats.stoneTrim, 10, 0.1, 0.46, 0, 4.16, -13 + 0.23, { uv: 1.5 });
    // wooden casings around the three doors
    for (const d of DOORS.filter((x) => x.room === 'central')) {
      buildDoorSurround(sb, mats, { x: d.position[0], z: -13, w: d.width, h: d.height, inward: 1, style: 'wood' });
    }
    // entrance-side faces of the hall door (surround seen from inside)
    buildDoorSurround(sb, mats, { x: 0, z: -0.3, w: 2.1, h: 3.5, inward: -1, style: 'stone' });

    // sconces between the doors
    for (const x of [-1.15, 1.15]) { const sc = sconce(mats); placeStatic(sb, g, sc, x, 2.35, -13); }
    // left: tall vitrine with bust & amphora
    const left = displayCabinet(mats, { w: 1.6, d: 0.7, baseH: 0.9, caseH: 1.05, items: [place(bust(mats), -0.35, 0, 0, 0.2), place(vase(mats, { h: 0.42, seed: 2 }), 0.4, 0, 0, 0)] });
    placeStatic(sb, g, left, -4.5, 0, -10.6, Math.PI / 2);
    collision.addRect(-4.5, -10.6, 0.75, 1.65);
    placeStatic(sb, g, vase(mats, { h: 0.55, seed: 7 }), -4.45, 0, -12.35);
    collision.addRect(-4.45, -12.35, 0.4, 0.4);
    // right: low glass sideboard + statue
    const right = displayCabinet(mats, { w: 1.9, d: 0.55, baseH: 0.95, caseH: 0.55, items: [place(vase(mats, { h: 0.3, seed: 4 }), -0.5, 0, 0, 0), place(armillary(mats), 0.4, 0, 0, 0)] });
    placeStatic(sb, g, right, 4.6, 0, -8.8, -Math.PI / 2);
    collision.addRect(4.6, -8.8, 0.6, 1.95);
    const pl = plinth(mats, { w: 0.55, h: 0.7 }); placeStatic(sb, g, pl, 4.35, 0, -11.8);
    const st = robedStatue(mats, { seed: 3 }); placeStatic(sb, g, st, 4.35, 0.7, -11.8, -0.5);
    collision.addRect(4.35, -11.8, 0.7, 0.7);
    const relief = painting(mats, { w: 0.8, h: 1.0, kind: 'abstract', seed: 9 }); placeStatic(sb, g, relief, 4.97, 2.5, -6.2, -Math.PI / 2);
    const port = painting(mats, { w: 0.9, h: 1.15, kind: 'stilllife', seed: 12 }); placeStatic(sb, g, port, -4.97, 2.5, -6.0, Math.PI / 2);
    // centre: museum plan on a table
    const tbl = desk(mats, { w: 1.2, d: 0.6, drawers: false }); placeStatic(sb, g, tbl, 0, 0, -6.4);
    collision.addRect(0, -6.4, 1.25, 0.65);
    const plan = paperSheet(mats, { w: 0.42, h: 0.3, lines: ['   PLAN', '', ' I · II · III'], seed: 31 });
    plan.position.set(0.1, 0.765, -6.35); plan.rotation.y = 0.15; g.add(plan);
    this._doc('central', 'central-plan', plan);
    // benches
    for (const sx of [-1, 1]) { const b = bench(mats); placeStatic(sb, g, b, sx * 2.9, 0, -4.6, Math.PI / 2); collision.addRect(sx * 2.9, -4.6, 0.45, 1.85); }
    // crates + restorer note, ladder, debris
    placeStatic(sb, g, crate(mats, 0.65), -4.2, 0, -1.4, 0.2);
    placeStatic(sb, g, crate(mats, 0.5), -4.25, 0.52, -1.4, -0.3);
    placeStatic(sb, g, crate(mats, 0.55), -3.4, 0, -1.0, 0.7);
    collision.addRect(-3.9, -1.25, 1.4, 0.9);
    const note = paperSheet(mats, { handwritten: true, lines: ['', ' Si quelqu’un', ' trouve ce mot…'], seed: 41, w: 0.18, h: 0.24 });
    note.position.set(-4.25, 0.92, -1.42); note.rotation.y = 0.4; g.add(note);
    this._doc('central', 'central-restorer', note);
    const lad = ladder(mats, 3.2); placeStatic(sb, g, lad, 4.55, 0, -2.6, -Math.PI / 2); collision.addRect(4.6, -2.6, 0.6, 0.6);
    placeStatic(sb, g, debrisPile(mats, { seed: 21, r: 0.45 }), -1.25, 0, -12.4);
    placeStatic(sb, g, debrisPile(mats, { seed: 22, r: 0.3, n: 10 }), 3.3, 0, -3.2);
    for (const [x, z, r, s] of [[-1.4, -8.2, 0.6, 5], [1.8, -10.2, 2.0, 6], [-0.6, -3.1, -0.4, 7]]) {
      const p = paperSheet(mats, { seed: s, curl: 0.02 }); p.position.set(x, 0.015, z); p.rotation.y = r; g.add(p);
    }
    const iv = ivy(mats, { w: 1.4, h: 3.0, seed: 9 }); iv.position.set(-4.97, 2.0, -2.5); iv.rotation.y = Math.PI / 2; g.add(iv);

    // lights: cool fill from high windows + warm spill from the 2006 corridor
    const fill = new THREE.PointLight(0x8f9cb0, 6, 14, 1.6); fill.position.set(0, 5.2, -6.5); g.add(fill);
    for (const x of [-1.15, 1.15]) {
      const l = new THREE.PointLight(0xffb878, 1.4, 5, 2); l.position.set(x, 2.55, -12.7); g.add(l);
      if (x > 0) this.sconceLight = l;
    }
    this._dust(g, new THREE.Box3(new THREE.Vector3(-4.5, 0.3, -12.5), new THREE.Vector3(4.5, 5.5, -1)), this.quality === 'high' ? 380 : 140);
    this._shaft(g, new THREE.Vector3(-3.2, 3.2, -4.2), 1.8, 6.5, new THREE.Euler(0, Math.PI / 2, -0.95), 0.045);
    this._shaft(g, new THREE.Vector3(-3.2, 3.2, -9.2), 1.8, 6.5, new THREE.Euler(0, Math.PI / 2, -0.95), 0.045);

    g.add(sb.build('central-static'));
    this._hoistLights(g);
    this.doors.build('central', g);
    this.root.add(g);
    this.rooms.central = g;
  }

  // ---------------------------------------------------------------- 2006 wing
  buildWing2006() {
    const { mats, collision } = this;
    const g = new THREE.Group(); g.name = 'room:room-2006';
    const sb = new StaticBuilder();

    // corridor with warm sconce and arch
    buildRoomShell(sb, collision, mats, {
      x0: -0.8, x1: 0.8, z0: -17, z1: -13.3, h: 2.9, wainscot: 1.0, cornice: false,
      walls: { s: { faceOnly: true, openings: [{ c: 0, w: 1.15, h: 2.45 }] }, n: { none: true } },
    });
    const carch = new THREE.TorusGeometry(0.72, 0.1, 6, 24, Math.PI);
    sb.mesh(carch, mats.stoneTrim, new THREE.Vector3(0, 2.2, -16.9));
    const csc = sconce(mats); placeStatic(sb, g, csc, -0.8, 1.9, -15.2, Math.PI / 2);
    const corridorLight = new THREE.PointLight(0xffb070, 5, 7, 1.7); corridorLight.position.set(-0.4, 2.1, -15.2); g.add(corridorLight);
    this.corridorLight = corridorLight;

    // room
    buildRoomShell(sb, collision, mats, {
      x0: -3.5, x1: 3.5, z0: -24, z1: -17, h: 3.4, wainscot: 0, cornice: false, beams: 2,
      wallMat: mats.stone, wallUV: 2.6,
      walls: {
        s: { openings: [{ c: 0, w: 1.45, h: 2.55 }] },
        n: { openings: openingsFor('room-2006', 'n') },
        e: { openings: [{ c: -19.6, w: 1.0, h: 1.3, bottom: 1.2 }] },
      },
    });
    buildWindow(sb, mats, { x: 3.5, zc: -19.6, w: 1.0, bottom: 1.2, h: 1.3, inward: -1 });
    // The former internal door of Room I was removed: the north wall is continuous.
    // A museum exhibit panel now occupies that bay.
    const panel = plaque(mats, ['FONDS D’ARCHIVES — 2006', '', 'Postes de travail, disquettes,', 'premiers sites web des musées.'], { w: 0.78, h: 0.5, font: '28px "Cormorant Garamond", serif' });
    panel.position.set(1.5, 1.62, -24 + 0.02); g.add(panel);
    sb.box(mats.wood, 0.86, 0.58, 0.03, 1.5, 1.62, -24 + 0.005, { uv: 1 });
    const panelLight = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.06), mats.brass); panelLight.position.set(1.5, 1.98, -23.95); g.add(panelLight);
    const ex = plaque(mats, ['SALLE I — 2006', 'Poste de travail reconstitué'], { w: 0.7, h: 0.22, font: '30px "Cormorant Garamond", serif' });
    ex.position.set(1.4, 1.55, -17.0 - 0.02); ex.rotation.y = Math.PI; g.add(ex);

    // rustic table + workstation
    const T = new THREE.Group();
    T.add(boxMesh(mats.woodLight, 1.75, 0.06, 0.82, 0, 0.76, 0, { uv: 1.2, round: 0.01 }));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) T.add(boxMesh(mats.woodLight, 0.08, 0.73, 0.08, sx * 0.78, 0.365, sz * 0.34));
    for (const sz of [-1, 1]) T.add(boxMesh(mats.woodLight, 1.5, 0.08, 0.03, 0, 0.66, sz * 0.34));
    placeStatic(sb, g, T, -1.3, 0, -23.5);
    collision.addRect(-1.3, -23.5, 1.8, 0.86);
    const ws = createWorkstation(mats);
    ws.group.position.set(-1.25, 0.79, -23.52);
    g.add(ws.group);
    this.workstation = ws;
    // monitor sticky note
    const sticky = stickyNote(['archiviste', 'memoire06'], '#c4b45c');
    sticky.position.set(0.17, 0.33, 0.19); sticky.rotation.z = -0.12; ws.head.add(sticky);
    this._doc('room-2006', 'monitor-sticky', sticky, 1.9);
    // desk props
    const memo = paperSheet(mats, { lines: ['NOTE DE SERVICE', '', '— — — — — —', '— — — — —', '— — — — — — —'], seed: 51 });
    memo.position.set(-1.92, 0.795, -23.3); memo.rotation.y = 0.25; g.add(memo);
    this._doc('room-2006', 'desk-memo', memo);
    const stack = paperStack(mats, { n: 7, seed: 9 }); placeStatic(sb, g, stack, -1.98, 0.79, -23.72, -0.2);
    const lamp = deskLamp(mats); lamp.group.position.set(-2.0, 0.79, -23.78); lamp.group.rotation.y = 0.5; g.add(lamp.group);
    lamp.light.intensity = 2.4;
    this.deskLight = lamp.light;
    const mg = mug(mats); placeStatic(sb, g, mg, -0.58, 0.79, -23.25);
    for (let i = 0; i < 3; i++) { const f = floppyDisk([0x2b2d30, 0x3a3f46, 0x5a4a3a][i]); f.position.set(-1.72 + i * 0.015, 0.79 + i * 0.004, -23.12); f.rotation.y = 0.3 + i * 0.2; g.add(f); }
    // chair
    const ch = officeChair(mats); placeStatic(sb, g, ch, -1.35, 0, -22.65, Math.PI + 0.15); collision.addRect(-1.35, -22.65, 0.55, 0.55);
    // trash bin with crumpled note
    const bin = trashBin(mats); placeStatic(sb, g, bin, -0.12, 0, -23.55);
    collision.addRect(-0.12, -23.55, 0.32, 0.32);
    const crumple = crumpledPaper(mats, 6); crumple.position.set(-0.12, 0.3, -23.55); g.add(crumple);
    this._doc('room-2006', 'trash-note', crumple);
    placeStatic(sb, g, vase(mats, { h: 0.5, seed: 9 }), 0.4, 0, -23.7);
    // portrait above desk
    const pt = painting(mats, { w: 0.6, h: 0.8, kind: 'portrait', seed: 15 }); placeStatic(sb, g, pt, -1.3, 2.05, -23.97);
    // filing cabinet (drawer 2006 openable) + book on top
    const fc = filingCabinet(mats, { drawers: 4 });
    fc.group.position.set(-3.18, 0, -21.9); fc.group.rotation.y = Math.PI / 2; g.add(fc.group);
    collision.addRect(-3.18, -21.9, 0.62, 0.5);
    this._drawer(fc.drawers[3], 'drawer-2006');
    const bk = book(mats, { color: 0x5d3a2a, w: 0.17, h: 0.24, t: 0.04 }); bk.position.set(-3.15, 1.32, -21.85); bk.rotation.y = 0.4; g.add(bk);
    this._doc('room-2006', 'shelf-book', bk);
    // bookshelf
    const shelf = bookshelf(mats, { w: 1.6, h: 2.1, seed: 6 }); placeStatic(sb, g, shelf, -3.3, 0, -19.4, Math.PI / 2);
    collision.addRect(-3.3, -19.4, 0.4, 1.65);
    // corkboard + calendar on east wall
    const cb = corkboard(mats); placeStatic(sb, g, cb, 3.48, 1.6, -22.2, -Math.PI / 2);
    const notes = new THREE.Group(); notes.position.set(3.46, 1.6, -22.2); notes.rotation.y = -Math.PI / 2; g.add(notes);
    for (const [x, y, lines, col] of [[-0.25, 0.12, ['réunion', 'mardi 10h'], '#bdb48a'], [0.08, -0.1, ['sauvegarde', 'vendredi'], '#c9c09a']]) {
      const n = stickyNote(lines, col); n.position.set(x, y, 0.02); n.rotation.z = (x > 0 ? 0.1 : -0.08); notes.add(n);
      const p = pin(); p.position.set(x, y + 0.03, 0.025); notes.add(p);
    }
    const cipher = stickyNote(['Karim', 'poste 214'], '#d2c27a'); cipher.position.set(0.28, 0.14, 0.02); cipher.rotation.z = 0.05; notes.add(cipher);
    const cpin = pin(0x2a4a6a); cpin.position.set(0.28, 0.17, 0.025); notes.add(cpin);
    this._doc('room-2006', 'cork-cipher', cipher);
    const cal = wallSheet(mats, ['  MARS 2006', '', ' L  M  M  J  V', '       1  2 (3)', ' 6  7  8  9 10', '13 14 15 16 17'], { w: 0.32, h: 0.44 });
    cal.position.set(3.47, 1.5, -21.1); cal.rotation.y = -Math.PI / 2; g.add(cal);
    this._doc('room-2006', 'calendar-2006', cal);
    // 2006 artifacts vitrine
    const arts = [place(flipPhone(), -0.3, 0, 0, 0.3), place(mp3Player(), -0.05, 0, 0, -0.2), place(usbKey(), 0.15, 0, 0.05, 0.6), place(cdSpindle(), 0.33, 0, 0, 0)];
    const vit = displayCabinet(mats, { w: 1.0, d: 0.5, baseH: 0.85, caseH: 0.35, items: arts });
    placeStatic(sb, g, vit, 2.75, 0, -17.9, -Math.PI / 2);
    collision.addRect(2.75, -17.9, 0.55, 1.05);

    // ---- Room 01 mission: wall note, restoration terminal, secure locker, key
    const note = wallNote(mats);
    note.position.set(0.32, 1.52, -23.985); note.rotation.z = 0.025; g.add(note);
    this._doc('room-2006', 'wall-note', note, 2.4);
    const cab = securityCabinet(mats);
    cab.group.position.set(2.82, 0, -23.75); g.add(cab.group);
    collision.addRect(2.82, -23.68, 0.78, 0.56);
    const term = restorationTerminal(mats);
    term.group.position.set(2.82, 1.46, -24 + 0.002); g.add(term.group);
    g.add(conduit(mats, new THREE.Vector3(2.92, 1.28, -23.96), new THREE.Vector3(2.98, 1.05, -23.93), 0.03));
    const key = antiqueKey(mats);
    key.position.copy(cab.keyAnchor.position); key.rotation.y = 0.35; cab.group.add(key);
    const nook = new THREE.PointLight(0xffd6a0, 1.1, 3.2, 1.8); nook.position.set(2.2, 2.3, -23.1); g.add(nook);
    this.mission2006 = { note, cabinet: cab, terminal: term, key };

    // lights
    const ceil = new THREE.PointLight(0xd9c9a8, 2.2, 7, 1.8); ceil.position.set(0.3, 3.05, -20.3); g.add(ceil);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), mats.bulb); bulb.position.copy(ceil.position).add(new THREE.Vector3(0, 0.1, 0)); g.add(bulb);
    const cord = boxMesh(mats.black, 0.01, 0.25, 0.01, 0.3, 3.28, -20.3); g.add(cord);
    const win = new THREE.PointLight(0x9fb0c8, 2.0, 5, 1.8); win.position.set(3.0, 1.9, -19.6); g.add(win);
    this._dust(g, new THREE.Box3(new THREE.Vector3(-3, 0.3, -23.8), new THREE.Vector3(3, 3, -17.3)), this.quality === 'high' ? 200 : 80);

    g.add(sb.build('wing2006-static'));
    this._hoistLights(g);
    this.doors.build('room-2006', g);
    this.root.add(g);
    this.rooms['room-2006'] = g;
    this._installComputer();
  }

  // ---------------------------------------------------------------- helpers
  /** Lights live outside culled room groups so the light count never changes (no shader recompiles). */
  _hoistLights(g) {
    const lights = [];
    g.traverse((o) => { if (o.isLight) lights.push(o); });
    for (const l of lights) {
      this.root.attach(l);
      if (l.target) { l.target.updateMatrixWorld(true); this.root.attach(l.target); }
    }
  }

  /** Per-room animation callbacks (only run while that room is rendered). */
  animate(room, fn) { ((this.roomAnimated ||= {})[room] ||= []).push(fn); }

  _doc(room, docId, object, range = 2.2) {
    const doc = DOCUMENTS[docId];
    this.interactions.register({
      id: 'doc:' + docId, room, kind: 'document', object, range,
      prompt: () => (doc.prompt ? { action: tr(doc.prompt), name: '' } : { action: t('act.read'), name: tr(doc.title) }),
      action: (ctx) => this.game.inspectDocument(docId, object, ctx),
      describe2D: () => ({ name: tr(doc.title), status: this.game.state.get('inspected').includes('doc:' + docId) ? t('2d.read') : '' }),
    });
  }

  _drawer(drawerGroup, docId) {
    const doc = DOCUMENTS[docId];
    const paper = paperSheet(this.mats, { lines: ['FICHE', 'RESTAURATION', '', '— — — — —'], seed: 61, w: 0.2, h: 0.28 });
    paper.position.set(0, 0.05, -0.12); paper.rotation.set(0, 0, 0); paper.children[0].rotation.x = -Math.PI / 2 + 0.6;
    drawerGroup.add(paper);
    let open = false; let busy = false;
    const closedZ = drawerGroup.userData.closedZ;
    const toggle = async () => {
      if (busy) return; busy = true;
      this.audio.play('drawer', { close: open });
      const from = drawerGroup.position.z, to = open ? closedZ : closedZ + 0.42;
      await this.tweener.add({ duration: 0.55, ease: Ease.inOutQuad, onUpdate: (k) => { drawerGroup.position.z = from + (to - from) * k; } });
      open = !open; busy = false;
      this.game.state.setFlag('drawer-2006-open', open);
    };
    this.interactions.register({
      id: 'drawer:2006', room: 'room-2006', kind: 'drawer', object: drawerGroup.children[0], range: 2.0,
      prompt: () => (busy ? null : { action: open ? t('act.close') : t('act.open'), name: t('obj.drawer2006') }),
      action: () => toggle(),
      describe2D: () => ({ name: t('obj.drawer2006'), status: open ? t('door.open') : t('door.closed') }),
    });
    this.interactions.register({
      id: 'doc:' + docId, room: 'room-2006', kind: 'document', object: paper, range: 2.0,
      enabled: () => open,
      prompt: () => ({ action: t('act.read'), name: tr(doc.title) }),
      action: (ctx) => this.game.inspectDocument(docId, paper, ctx),
      describe2D: () => ({ name: tr(doc.title) }),
    });
    this.drawer2006 = { toggle, isOpen: () => open };
  }

  _installComputer() {
    const ws = this.workstation;
    this.interactions.register({
      id: 'pc:power', room: 'room-2006', kind: 'power', object: ws.tower, range: 2.0,
      prompt: () => {
        const c = this.game.state.computer('pc-2006');
        return { action: c.powered ? t('act.powerOff') : t('act.powerOn'), name: t('obj.tower') };
      },
      action: () => this.game.togglePower('pc-2006'),
      describe2D: () => ({ name: t('obj.tower'), status: this.game.state.computer('pc-2006').powered ? t('pc.on') : t('pc.off') }),
    });
    const screenTargets = new THREE.Group();
    // monitor + keyboard both enter computer mode
    this.interactions.register({
      id: 'pc:use', room: 'room-2006', kind: 'computer', object: ws.monitor, range: 2.1,
      prompt: () => ({ action: t('act.use'), name: t('obj.computer') }),
      action: (ctx) => this.game.enterComputer(ctx),
      describe2D: () => ({ name: t('obj.computer') }),
    });
    this.interactions.register({
      id: 'pc:keyboard', room: 'room-2006', kind: 'computer', object: ws.keyboard, range: 2.1,
      prompt: () => ({ action: t('act.use'), name: t('obj.computer') }),
      action: (ctx) => this.game.enterComputer(ctx),
      hidden2D: true,
    });
    void screenTargets;
  }

  _dust(parent, box, count) {
    const pos = new Float32Array(count * 3);
    const size = new THREE.Vector3(); box.getSize(size);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = box.min.x + Math.random() * size.x;
      pos[i * 3 + 1] = box.min.y + Math.random() * size.y;
      pos[i * 3 + 2] = box.min.z + Math.random() * size.z;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ map: dustSprite(), size: 0.025, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xd8cbb4 });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    parent.add(pts);
    const seeds = Float32Array.from({ length: count }, () => Math.random() * 100);
    this.animated.push((dt, time) => {
      const a = geo.attributes.position.array;
      for (let i = 0; i < count; i++) {
        const s = seeds[i];
        a[i * 3] += Math.sin(time * 0.15 + s) * dt * 0.03;
        a[i * 3 + 1] += (Math.sin(time * 0.1 + s * 2) * 0.5 - 0.15) * dt * 0.04;
        a[i * 3 + 2] += Math.cos(time * 0.12 + s) * dt * 0.03;
        if (a[i * 3 + 1] < box.min.y) a[i * 3 + 1] = box.max.y;
      }
      geo.attributes.position.needsUpdate = true;
    });
  }

  _shaft(parent, pos, w, h, rot, opacity) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({
      map: shaftTexture(), transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, color: 0xc8d2e0, fog: false,
    }));
    m.position.copy(pos); m.rotation.copy(rot);
    m.renderOrder = 3;
    parent.add(m);
    return m;
  }

  /** Which logical room contains (x, z). */
  roomAt(x, z) {
    if (z > -0.3) return 'hall';
    if (z > -13.3 && x > -5.2 && x < 5.2) return 'central';
    if (x < -12) return 'memory-map';
    if (x < -3.75 || (x < -1.3 && z > -17)) return 'room-2026';
    if (x > 3.9 || (x > 1.3 && z > -17)) return 'room-2046';
    return 'room-2006';
  }

  /** Room-based visibility culling (rooms that are not built yet are simply absent). */
  updateVisibility(room) {
    const vis = {
      hall: ['hall', 'central'],
      central: ['hall', 'central', 'room-2006', 'room-2026', 'room-2046'],
      'room-2006': ['central', 'room-2006'],
      'room-2026': ['central', 'room-2026', 'memory-map'],
      'memory-map': ['room-2026', 'memory-map'],
      'room-2046': ['central', 'room-2046'],
    }[room] || Object.keys(this.rooms);
    for (const [k, g] of Object.entries(this.rooms)) g.visible = vis.includes(k);
    this.visibleRoom = room;
  }

  update(dt, time) {
    for (const fn of this.animated) fn(dt, time);
    for (const [room, fns] of Object.entries(this.roomAnimated || {})) if (this.rooms[room]?.visible) for (const fn of fns) fn(dt, time);
    // subtle candle-like flicker of warm practicals
    const f = 1 + Math.sin(time * 7.3) * 0.02 + Math.sin(time * 13.1) * 0.015;
    if (this.corridorLight) this.corridorLight.intensity = 5 * f;
  }
}

// ---------------------------------------------------------------- utils
export function place(obj, x, y, z, ry = 0) { obj.position.set(x, y, z); obj.rotation.y = ry; return obj; }

/** Bake a prop into the static batch; dynamic children (glass) are re-parented to `parent`. */
export function placeStatic(sb, parent, group, x, y, z, ry = 0) {
  group.position.set(x, y, z); group.rotation.y = ry;
  group.updateMatrixWorld(true);
  bakeGroup(sb, group);
  const dyn = [];
  group.traverse((o) => { if (o.userData.dynamic) dyn.push(o); });
  for (const o of dyn) {
    o.updateMatrixWorld(true);
    const m = o.matrixWorld.clone();
    o.removeFromParent();
    m.decompose(o.position, o.quaternion, o.scale);
    parent.add(o);
  }
  return group;
}

export { labelTexture };
