import * as THREE from 'three';

const EYE = 1.62;
const RADIUS = 0.28;

/**
 * Smooth first-person walker: acceleration/deceleration, circle-vs-AABB
 * collisions, optional (off by default) gentle head bob, footstep events.
 */
export class FirstPersonController {
  constructor({ camera, input, collision, settings, bus }) {
    this.camera = camera; this.input = input; this.collision = collision; this.settings = settings; this.bus = bus;
    this.pos = new THREE.Vector3(0, 0, 0);
    this.vel = new THREE.Vector2();
    this.yaw = 0; this.pitch = 0;
    this.enabled = false;
    this.touchMove = { x: 0, y: 0 }; // joystick, -1..1
    this.touchLook = { dx: 0, dy: 0 };
    this.stepDist = 0;
    this.bobT = 0;
    this.walkSpeed = 1.9; this.runSpeed = 3.4;
  }

  setPose({ x, z, yaw = 0, pitch = 0 }) {
    this.pos.set(x, 0, z); this.yaw = yaw; this.pitch = pitch; this.vel.set(0, 0);
    this.applyCamera(0);
  }

  getPose() { return { x: +this.pos.x.toFixed(3), z: +this.pos.z.toFixed(3), yaw: +this.yaw.toFixed(4), pitch: +this.pitch.toFixed(4) }; }

  /** Pose taken from the current camera (after a cinematic). */
  syncFromCamera() {
    const e = new THREE.Euler().setFromQuaternion(this.camera.quaternion, 'YXZ');
    this.yaw = e.y; this.pitch = e.x;
    this.pos.set(this.camera.position.x, 0, this.camera.position.z);
  }

  update(dt) {
    if (!this.enabled) return;
    const sens = this.settings.get('sensitivity');
    const inv = this.settings.get('invertY') ? -1 : 1;
    const m = this.input.consumeMouse();
    this.yaw -= (m.dx * 0.0022 + this.touchLook.dx * 0.0045) * sens;
    this.pitch -= (m.dy * 0.0022 + this.touchLook.dy * 0.0045) * sens * inv;
    this.touchLook.dx = 0; this.touchLook.dy = 0;
    this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch));

    const I = this.input;
    let fx = 0, fz = 0;
    if (I.isDown('KeyW', 'ArrowUp')) fz += 1;
    if (I.isDown('KeyS', 'ArrowDown')) fz -= 1;
    if (I.isDown('KeyA', 'ArrowLeft')) fx -= 1;
    if (I.isDown('KeyD', 'ArrowRight')) fx += 1;
    fx += this.touchMove.x; fz += this.touchMove.y;
    const len = Math.hypot(fx, fz);
    if (len > 1) { fx /= len; fz /= len; }
    const running = I.isDown('ShiftLeft', 'ShiftRight') || Math.hypot(this.touchMove.x, this.touchMove.y) > 0.95;
    const speed = running ? this.runSpeed : this.walkSpeed;
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    // forward = -Z rotated by yaw
    const tx = (fx * cos - fz * sin) * speed;
    const tz = (-fx * sin - fz * cos) * speed;
    const accel = len > 0.01 ? 9 : 11;
    const k = 1 - Math.exp(-accel * dt);
    this.vel.x += (tx - this.vel.x) * k;
    this.vel.y += (tz - this.vel.y) * k;

    const before = { x: this.pos.x, z: this.pos.z };
    const p = { x: this.pos.x + this.vel.x * dt, z: this.pos.z + this.vel.y * dt };
    this.collision.resolve(p, RADIUS);
    this.pos.x = p.x; this.pos.z = p.z;
    const moved = Math.hypot(p.x - before.x, p.z - before.z);
    // if blocked, bleed velocity so we don't "stick" to walls
    if (dt > 0 && moved < Math.hypot(this.vel.x, this.vel.y) * dt * 0.5) this.vel.multiplyScalar(0.6);

    this.stepDist += moved;
    const stride = running ? 0.85 : 0.72;
    if (this.stepDist > stride) { this.stepDist = 0; this.bus.emit('player:step', { run: running }); }
    this.bobT += moved * (Math.PI * 2 / (stride * 2));
    this.applyCamera(moved / Math.max(dt, 1e-4));
  }

  applyCamera(speed = 0) {
    let bob = 0, sway = 0;
    if (this.settings.get('headBob') && !this.settings.get('reducedMotion')) {
      const amp = Math.min(1, speed / this.walkSpeed) * 0.018;
      bob = Math.sin(this.bobT * 2) * amp; sway = Math.cos(this.bobT) * amp * 0.6;
    }
    this.camera.position.set(this.pos.x, EYE + bob, this.pos.z);
    this.camera.rotation.set(this.pitch, this.yaw, sway * 0.5, 'YXZ');
  }
}

export const PLAYER_EYE = EYE;
