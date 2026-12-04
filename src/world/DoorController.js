import * as THREE from 'three';
import { DOORS } from '../data/doors.js';
import { createDoorway } from '../objects/Door.js';
import { createChainLock } from '../objects/ChainLock.js';
import { antiqueKey } from '../objects/MissionProps.js';
import { plaque } from '../objects/Furniture.js';
import { Ease } from '../core/Tween.js';
import { tr, t } from '../i18n/index.js';

const OPEN_ANGLE = 1.62;

/**
 * Builds every door from data/doors.js, keeps its runtime state in sync with
 * GameState and plays lock-release / opening animations.
 */
export class DoorController {
  constructor({ bus, state, collision, tweener, audio, mats, interactions }) {
    this.bus = bus; this.state = state; this.collision = collision; this.tweener = tweener;
    this.audio = audio; this.mats = mats; this.interactions = interactions;
    this.doors = new Map();
    /** Optional { canUseKeyOn(cfg), onKeyUsed(id) } — set by the game for `requiresKey` doors. */
    this.keyHandler = null;
    bus.on('challenge:effect', (fx) => {
      if (fx.type === 'unlockDoor') this.unlock(fx.door, { silent: fx.silent, autoOpen: !fx.silent });
    });
  }

  configsFor(room) { return DOORS.filter((d) => d.room === room); }

  /** Build doors belonging to `room` inside `parent`. */
  build(room, parent) {
    for (const cfg of this.configsFor(room)) this._buildDoor(cfg, parent);
  }

  _buildDoor(cfg, parent) {
    const st = this.state.doorState(cfg.id, { ...cfg.initial });
    const root = new THREE.Group();
    root.name = 'door:' + cfg.id;
    root.position.set(...cfg.position);
    root.rotation.y = cfg.rotationY || 0;
    parent.add(root);

    const { group, leaves } = createDoorway(this.mats, { width: cfg.width, height: cfg.height, double: !!cfg.double, ...(cfg.style ? { style: cfg.style } : {}) });
    group.position.z = -0.15; // centred in the wall thickness
    root.add(group);

    // collider across the opening (world space AABB)
    const hw = cfg.width / 2;
    const p = new THREE.Vector3(), q = new THREE.Vector3();
    root.updateMatrixWorld(true);
    p.set(-hw, 0, -0.28).applyMatrix4(root.matrixWorld);
    q.set(hw, 0, -0.02).applyMatrix4(root.matrixWorld);
    const colliderId = this.collision.addBox(p.x, p.z, q.x, q.z, { tag: 'door' });

    let lock = null;
    if (cfg.lock === 'chains' && st.locked) {
      lock = createChainLock(this.mats, { width: cfg.width, height: cfg.height });
      lock.group.position.z = -0.1;
      root.add(lock.group);
    }
    if (cfg.plaque) {
      const pl = plaque(this.mats, tr(cfg.plaque), { w: 0.5, h: 0.2, font: '40px "Cormorant Garamond", serif' });
      pl.position.set(0, cfg.height + 0.42, 0.03);
      root.add(pl);
    }

    const door = { cfg, root, leaves, colliderId, lock, open: false, locked: !!st.locked, animating: false };
    this.doors.set(cfg.id, door);
    if (st.open && !cfg.cinematic) this._setOpenImmediate(door, true);

    if (!cfg.cinematic) {
      // interaction target: the leaf meshes + chains
      this.interactions.register({
        id: 'door:' + cfg.id,
        room: cfg.room,
        kind: 'door',
        object: root,
        range: 2.6,
        prompt: () => {
          if (door.animating) return null;
          if (door.locked && this.keyHandler?.canUseKeyOn(cfg)) return { action: t('act.unlockDoor'), name: '' };
          if (door.locked) return { action: t('act.examine'), name: tr(cfg.label), locked: true };
          if (door.open) return null;
          return { action: t('act.open'), name: tr(cfg.label) };
        },
        action: () => this.interact(cfg.id),
        describe2D: () => ({
          name: tr(cfg.label),
          status: door.locked ? t('door.locked') : door.open ? t('door.open') : t('door.closed'),
          to: cfg.to,
        }),
      });
    }
    return door;
  }

  get(id) { return this.doors.get(id); }

  interact(id) {
    const d = this.doors.get(id);
    if (!d || d.animating) return;
    if (d.locked) {
      if (this.keyHandler?.canUseKeyOn(d.cfg)) { this.unlockWithKey(id); return; }
      this.audio.play('doorLocked');
      this._rattle(d);
      this.bus.emit('door:locked', { id, hint: d.cfg.requiresKey ? t('door.needsKey') : (tr(d.cfg.lockedHint) || t('door.lockedGeneric')) });
      return;
    }
    if (!d.open) this.open(id);
  }

  /** Player uses the matching key: insert + turn it in the padlock, then release the chains and open. */
  async unlockWithKey(id, { reducedMotion = false } = {}) {
    const d = this.doors.get(id);
    if (!d || !d.locked || d.animating) return;
    d.animating = true;
    this.bus.emit('door:key-used', { id, item: d.cfg.requiresKey });
    this.keyHandler?.onKeyUsed?.(id);
    if (d.lock && !reducedMotion) {
      const pad = d.lock.padlock;
      const holder = new THREE.Group();
      holder.position.copy(pad.position).add(new THREE.Vector3(0, -0.02, 0.16));
      const key = this.keyHandler?.keyModel?.(d.cfg) || antiqueKey(this.mats, { tag: '' });
      if (key.userData.proxy) key.remove(key.userData.proxy);
      key.rotation.y = Math.PI / 2; key.position.x = 0; key.scale.setScalar(0.8);
      holder.add(key); pad.parent.add(holder);
      this.audio.play('keyTurn');
      await this.tweener.add({ duration: 0.45, ease: Ease.outQuad, onUpdate: (k) => { holder.position.z = pad.position.z + 0.16 - k * 0.1; } });
      await this.tweener.add({ duration: 0.35, ease: Ease.inOutQuad, onUpdate: (k) => { holder.rotation.z = k * Math.PI / 2; } });
      await this.tweener.wait(0.15);
      pad.parent.remove(holder);
    }
    d.animating = false;
    await this.unlock(id, { autoOpen: true });
  }

  _rattle(d) {
    if (!d.lock) return;
    const pad = d.lock.padlock; const y0 = pad.userData.y0 ?? (pad.userData.y0 = pad.position.y);
    this.tweener.add({ duration: 0.5, ease: Ease.linear, onUpdate: (k) => { pad.rotation.z = Math.sin(k * 30) * 0.15 * (1 - k); pad.position.y = y0 + Math.abs(Math.sin(k * 20)) * 0.01 * (1 - k); } });
    for (const l of d.leaves) {
      this.tweener.add({ duration: 0.4, ease: Ease.linear, onUpdate: (k) => { l.pivot.rotation.y = Math.sin(k * 25) * 0.012 * (1 - k) * l.sign; } });
    }
  }

  async open(id, { duration = 1.8, silent = false } = {}) {
    const d = this.doors.get(id);
    if (!d || d.open || d.animating) return;
    d.animating = true;
    if (!silent) this.audio.play('doorOpen', { heavy: !!d.cfg.double });
    await this.tweener.add({
      duration, ease: Ease.inOutCubic, delay: 0.15,
      onUpdate: (k) => { for (const l of d.leaves) l.pivot.rotation.y = k * OPEN_ANGLE * l.sign; },
    });
    this.collision.setEnabled(d.colliderId, false);
    d.open = true; d.animating = false;
    this.state.setDoor(id, { open: true, locked: false });
    this.bus.emit('door:opened', { id, to: d.cfg.to });
  }

  _setOpenImmediate(d, open) {
    for (const l of d.leaves) l.pivot.rotation.y = open ? OPEN_ANGLE * l.sign : 0;
    this.collision.setEnabled(d.colliderId, !open);
    d.open = open;
  }

  /** Release chains and padlock, then optionally open the door. */
  async unlock(id, { silent = false, autoOpen = true } = {}) {
    const d = this.doors.get(id);
    if (!d) { this.state.setDoor(id, { locked: false }); return; }
    if (!d.locked) return;
    d.locked = false;
    this.state.setDoor(id, { locked: false });
    if (silent || !d.lock) {
      if (d.lock) { d.root.remove(d.lock.group); d.lock = null; }
      return;
    }
    d.animating = true;
    const { padlock, shackle, chains, group } = d.lock;
    this.audio.play('unlock');
    // shackle pops
    await this.tweener.add({ duration: 0.35, ease: Ease.outBack, onUpdate: (k) => { shackle.position.y = k * 0.035; shackle.rotation.y = k * 0.6; } });
    // padlock & chains fall
    const y0 = padlock.position.y; const floorY = 0.05;
    const fall = this.tweener.add({
      duration: 0.7, ease: Ease.inQuad,
      onUpdate: (k) => { padlock.position.y = y0 + (floorY - y0) * k; padlock.position.z = 0.2 * k + 0.13; padlock.rotation.x = k * 1.5; padlock.rotation.z = k * 0.8; },
    });
    const chainFalls = chains.map((c, i) => this.tweener.add({
      duration: 0.9 + i * 0.05, delay: 0.1 + (i % 2) * 0.08, ease: Ease.inQuad,
      onUpdate: (k) => { c.position.y = -k * 0.9; c.position.z = k * 0.25; c.rotation.z = (i % 2 ? 1 : -1) * k * 0.35; },
    }));
    await Promise.all([fall, ...chainFalls]);
    // fade and remove the hardware
    const matsToFade = [];
    group.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; matsToFade.push(o.material); } });
    await this.tweener.add({ duration: 1.2, delay: 0.6, onUpdate: (k) => { for (const m of matsToFade) m.opacity = 1 - k; } });
    d.root.remove(group); d.lock = null;
    d.animating = false;
    this.bus.emit('door:unlocked', { id });
    if (autoOpen && d.cfg.to) await this.open(id);
  }
}
