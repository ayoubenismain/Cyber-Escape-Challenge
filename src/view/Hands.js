import * as THREE from 'three';
import { Ease } from '../core/Tween.js';

/**
 * First-person hands & forearms (viewmodel).
 *
 * Rendered in a separate pass (own scene + camera, depth cleared) so the arms
 * never clip into walls or furniture and stay readable at any FOV. They sit
 * low in the frame — interaction prompts are drawn by the DOM HUD above them.
 *
 * Gestures: idle breathing, walk / run sway, reach (generic interaction),
 * pickup (item flies to the hand), push (doors), turn (key in a padlock),
 * hold (Ethernet plug while the cable is carried). Hidden outside explore
 * mode (computer, inspect, cinematic, 2D) and when the setting is off.
 * Reduced motion: no sway, gestures replaced by a short dip.
 */
export class Hands {
  constructor({ renderer, mats, settings, bus, tweener, controller }) {
    Object.assign(this, { renderer, settings, bus, tweener, controller });
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(54, 1, 0.01, 5);
    this.scene.add(new THREE.HemisphereLight(0xd9dde6, 0x2c2620, 1.3));
    const key = new THREE.DirectionalLight(0xfff0dc, 1.6); key.position.set(0.6, 1, 0.8); this.scene.add(key);
    this.lightKey = key;
    this.root = new THREE.Group(); this.scene.add(this.root);

    const skin = new THREE.MeshStandardMaterial({ color: 0xa87a5e, roughness: 0.7, metalness: 0 });
    const sleeve = new THREE.MeshStandardMaterial({ color: 0x23272e, roughness: 0.85 });
    const cuff = new THREE.MeshStandardMaterial({ color: 0x3a3f47, roughness: 0.8 });
    this.mats = { skin, sleeve, cuff };
    this.left = this._arm(-1);
    this.right = this._arm(1);
    this.root.add(this.left.group, this.right.group);
    for (const a of [this.left, this.right]) a.group.scale.setScalar(0.86);

    // flashlight held in the left hand
    const fl = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.016, 0.17, 14), mats.brass); body.rotation.x = Math.PI / 2; fl.add(body);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.02, 0.05, 16), mats.brass); head.rotation.x = Math.PI / 2; head.position.z = -0.105; fl.add(head);
    this.lens = new THREE.Mesh(new THREE.CircleGeometry(0.023, 16), new THREE.MeshBasicMaterial({ color: 0xfff3d0 }));
    this.lens.position.z = -0.131; this.lens.rotation.y = Math.PI; fl.add(this.lens);
    fl.position.set(0.0, 0.0, -0.05); fl.visible = false;
    this.left.grip.add(fl); this.flashlight = fl;

    // carried items (right hand)
    this.heldSlot = new THREE.Group(); this.heldSlot.position.set(0, 0.0, -0.06); this.right.grip.add(this.heldSlot);

    this.state = { visible: true, gesture: null, held: null, flashlight: false };
    this.t = 0; this.swayX = 0; this.swayY = 0; this.lower = 1; // 1 = hidden below the frame
    this.lastYaw = 0; this.lastPitch = 0;
    this.root.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.frustumCulled = false; } });

    bus.on('interaction:used', ({ kind }) => this.gestureFor(kind));
  }

  /** Procedural arm: sleeve, cuff, wrist, palm, four fingers and a thumb (merged per material at build). */
  _arm(side) {
    const group = new THREE.Group();
    const fore = new THREE.Group(); group.add(fore); // pivot at the elbow
    const { skin, sleeve, cuff } = this.mats;
    const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.05, 0.36, 14, 1, true), sleeve);
    sl.rotation.x = Math.PI / 2; sl.position.z = -0.17; fore.add(sl);
    const cf = new THREE.Mesh(new THREE.TorusGeometry(0.041, 0.009, 8, 18), cuff); cf.position.z = -0.35; fore.add(cf);
    const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.07, 12), skin); wrist.rotation.x = Math.PI / 2; wrist.position.z = -0.38; fore.add(wrist);
    const hand = new THREE.Group(); hand.position.z = -0.41; fore.add(hand); // wrist pivot
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.026, 0.085), skin); palm.position.z = -0.04; hand.add(palm);
    const fingers = [];
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Group();
      f.position.set((i - 1.5) * 0.019, 0, -0.082);
      const len = [0.062, 0.07, 0.066, 0.052][i];
      const seg = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, len, 3, 8), skin);
      seg.rotation.x = Math.PI / 2; seg.position.z = -len / 2; f.add(seg);
      hand.add(f); fingers.push(f);
    }
    const thumb = new THREE.Group(); thumb.position.set(-side * 0.038, -0.004, -0.03);
    const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.045, 3, 8), skin); th.rotation.x = Math.PI / 2; th.position.z = -0.025; thumb.add(th);
    thumb.rotation.y = side * 0.6; hand.add(thumb);
    const grip = new THREE.Group(); grip.position.set(0, -0.022, -0.07); hand.add(grip);
    group.userData.side = side;
    return { group, fore, hand, fingers, thumb, grip, side, curl: 0.25, pose: new THREE.Vector3(), rot: new THREE.Euler() };
  }

  setFlashlight(on) { this.state.flashlight = on; this.flashlight.visible = on; }

  /** Show an object in the right hand (e.g. the Ethernet plug) — null to clear. */
  hold(object) {
    this.heldSlot.clear();
    this.state.held = object || null;
    if (object) this.heldSlot.add(object);
  }

  get enabled() { return this.settings.get('showHands') !== false; }

  /** Play a short gesture. kinds: reach | pickup | push | turn | plug */
  async gesture(kind, { object = null } = {}) {
    if (!this.enabled || this._busy) return;
    this._busy = true;
    const reduced = this.settings.get('reducedMotion');
    const g = this.state.gesture = { kind, k: 0 };
    const dur = reduced ? 0.25 : { reach: 0.55, pickup: 0.7, push: 0.75, turn: 0.9, plug: 0.8 }[kind] || 0.55;
    if (object && kind === 'pickup') { this.heldSlot.add(object); object.position.set(0, 0, 0); }
    await this.tweener.add({ duration: dur, ease: Ease.inOutSine, onUpdate: (k) => { g.k = k; } });
    if (object && kind === 'pickup') this.heldSlot.remove(object);
    this.state.gesture = null; this._busy = false;
  }

  gestureFor(kind) {
    const map = { door: 'push', item: 'pickup', cabinet: 'reach', drawer: 'reach', terminal: 'reach', computer: 'reach', power: 'reach', document: 'reach', cable: 'reach', port: 'plug' };
    const g = map[kind];
    if (g) this.gesture(g);
  }

  resize(w, h) { this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }

  update(dt, { active, time }) {
    const show = active && this.enabled;
    const target = show ? 0 : 1;
    this.lower += (target - this.lower) * Math.min(1, dt * 7);
    this.root.visible = this.lower < 0.98;
    if (!this.root.visible) return;
    this.t += dt;
    const reduced = this.settings.get('reducedMotion');
    const c = this.controller;
    const speed = c ? Math.hypot(c.vel.x, c.vel.y) : 0;
    const run = speed > 2.5 ? 1 : 0;
    const walkAmt = Math.min(1, speed / 1.9);
    // look sway (lag behind the camera)
    const dy = c ? c.yaw - this.lastYaw : 0, dp = c ? c.pitch - this.lastPitch : 0;
    if (c) { this.lastYaw = c.yaw; this.lastPitch = c.pitch; }
    const swayK = reduced ? 0 : 1;
    this.swayX += (THREE.MathUtils.clamp(dy * 1.5, -0.04, 0.04) * swayK - this.swayX) * Math.min(1, dt * 8);
    this.swayY += (THREE.MathUtils.clamp(-dp * 1.5, -0.03, 0.03) * swayK - this.swayY) * Math.min(1, dt * 8);
    const breath = reduced ? 0 : Math.sin(this.t * 1.6) * 0.004;
    const bt = c ? c.bobT : 0;
    const bobX = reduced ? 0 : Math.cos(bt) * 0.012 * walkAmt * (1 + run * 0.8);
    const bobY = reduced ? 0 : Math.abs(Math.sin(bt)) * 0.012 * walkAmt * (1 + run * 0.8);

    // responsive placement: narrower screens pull the arms towards the centre & down
    const aspect = this.camera.aspect;
    const spread = THREE.MathUtils.clamp(0.25 + (aspect - 1) * 0.05, 0.19, 0.32);
    const drop = this.lower * 0.35;
    const g = this.state.gesture;
    const gk = g ? Math.sin(g.k * Math.PI) : 0;

    for (const arm of [this.left, this.right]) {
      const s = arm.side;
      const isRight = s > 0;
      const holding = isRight ? !!this.state.held : this.state.flashlight;
      let x = s * spread + this.swayX + bobX * (isRight ? 1 : -1);
      let y = -0.21 - drop + breath + this.swayY - bobY - (run * 0.02);
      let z = -0.06;
      let rx = 0.1 + run * 0.12, ry = s * 0.26, rz = s * 0.12;
      let curl = holding ? 1.25 : 0.7;
      // the left arm stays mostly lowered unless it holds the flashlight
      if (!isRight && !this.state.flashlight) { y -= 0.11; x -= 0.03; rx -= 0.1; }
      if (g && isRight) {
        if (g.kind === 'reach' || g.kind === 'pickup') { z -= gk * 0.12; y += gk * 0.06; x -= gk * 0.06; curl = g.kind === 'pickup' ? 0.35 + gk * 0.9 : 0.35 - gk * 0.25; rx -= gk * 0.2; }
        if (g.kind === 'push') { z -= gk * 0.16; y += gk * 0.1; x -= gk * 0.08; rx -= gk * 0.9; curl = 0.05; }
        if (g.kind === 'turn') { z -= Math.min(1, g.k * 3) * 0.12; y += 0.06 * gk; rz += Math.max(0, (g.k - 0.4) / 0.6) * -1.2; curl = 1.1; }
        if (g.kind === 'plug') { z -= gk * 0.14; y += gk * 0.04; x -= gk * 0.1; curl = 1.2; }
      }
      if (reduced && g && isRight) { y -= gk * 0.02; z -= gk * 0.04; }
      arm.group.position.set(x, y, z);
      arm.group.rotation.set(rx, ry, rz);
      arm.curl += (curl - arm.curl) * Math.min(1, dt * 12);
      for (let i = 0; i < arm.fingers.length; i++) arm.fingers[i].rotation.x = -arm.curl * (0.9 + i * 0.05);
      arm.thumb.rotation.x = -arm.curl * 0.4;
      arm.hand.rotation.x = holding ? -0.15 : 0.08;
    }
    // flashlight lens glow follows the real torch
    this.lens.material.color.setHex(this.state.flashlight ? 0xfff3d0 : 0x403a30);
    void time;
  }

  render() {
    if (!this.root.visible) return;
    const r = this.renderer;
    const auto = r.autoClear; r.autoClear = false;
    r.clearDepth();
    r.render(this.scene, this.camera);
    r.autoClear = auto;
  }

  dispose() {
    this.scene.traverse((o) => { o.geometry?.dispose?.(); });
    for (const m of Object.values(this.mats)) m.dispose();
  }
}
