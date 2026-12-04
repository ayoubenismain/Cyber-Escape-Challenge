import * as THREE from 'three';
import { Ease } from '../core/Tween.js';
import { t, tr, getLanguage } from '../i18n/index.js';
import { ITEMS } from '../data/items.js';
import { buildComputer2026, rot13 } from '../data/computer2026.js';
import { Horizon26OS, ScreenTexture26 } from '../computer/Horizon26.js';
import { ComputerMode } from '../computer/ComputerMode.js';
import { createAIProvider, normalizeMessage } from '../ai/AIProvider.js';
import { rj45Plug } from '../objects/ModernProps.js';

/**
 * Room 02 (2026) — "La Mémoire Connectée".
 *
 *   loose Ethernet cable → pick it up (held) → plug it into the router's LAN 1
 *   port (the RJ11 wall socket is a decoy) → workstation online → Mnémo AI
 *   reachable → Diagnostics files → base64(rot13(cmd)) reversed → "open map"
 *   → tell Mnémo AI → validate at the physical terminal → locker → map key
 *   → unlock the inner map door.
 *
 * Every step is a persistent flag in GameState.mission['room-2026']; the
 * visible world (cable layout, router LEDs, terminal, locker, key) is rebuilt
 * from those flags on load, so nothing can be duplicated or lost.
 *
 * The network is a pure game simulation: nothing touches the real network.
 */
const ROOM = 'room-2026';
const CHALLENGE = 'room2026-command';
const KEY = 'key_memory_map';
const PC = 'pc-2026';
const CABINET_OPEN_ANGLE = -1.75;
const CABLE_REACH = 4.2; // metres of slack from the tower's network card

export class Room2026Mission {
  constructor(game) {
    this.game = game;
    this.state = game.state; this.bus = game.bus; this.bridge = game.bridge; this.audio = game.audio;
    this.tweener = game.tweener; this.interactions = game.interactions; this.challenges = game.challenges;
    this.command = this.challenges.content(CHALLENGE).flag;
    this.busy = false;
    this.ai = createAIProvider(this.bridge.config || {}, this.bridge.adapter);
    this._bind();
  }

  get m() { return this.state.mission(ROOM); }
  get online() { return !!this.m.cableConnected; }

  stage() {
    const m = this.m;
    if (m.doorUnlocked) return 'door_unlocked';
    if (m.keyCollected) return 'key_collected';
    if (m.cabinetOpened) return 'cabinet_opened';
    if (m.commandValidated) return 'command_validated';
    if (m.aiCommand) return 'ai_command';
    if (m.decoded) return 'decoded';
    if (m.filesRead) return 'files';
    if (m.cableConnected) return 'online';
    if (m.cableHeld) return 'cable_held';
    if (m.visited) return 'visited';
    return 'not_started';
  }

  snapshot() { return { stage: this.stage(), flags: { ...this.m }, inventory: [...this.state.get('inventory')] }; }

  _mark(key, value = true) {
    const changed = this.state.markMission(ROOM, key, value);
    if (changed) this.updateObjective();
    return changed;
  }

  // ---------------------------------------------------------------- wiring
  _bind() {
    const b = this.bus;
    b.on('clue:discovered', ({ id }) => {
      if (id === 'pc26:readme') this._mark('readmeRead');
      if (id === 'pc26:python') this._mark('pythonRead');
      if (id === 'pc26:payload') this._mark('payloadRead');
      if (['pc26:readme', 'pc26:python', 'pc26:payload'].includes(id) && this.m.pythonRead && this.m.payloadRead) this._mark('filesRead');
    });
    b.on('pc26:decode', ({ op, result }) => {
      const r = normalizeMessage(String(result || ''));
      if (op.startsWith('Base64') && r === normalizeMessage(rot13(this.command))) this._mark('decodedB64');
      if (r === normalizeMessage(this.command)) { this._mark('decodedB64'); this._mark('decoded'); }
    });
    b.on('challenge:solved', ({ id }) => {
      if (id !== CHALLENGE) return;
      this.bridge.emit('flag_validated', { challengeId: id, room: ROOM });
    });
    b.on('challenge:effect', (fx) => { if (fx.type === 'unlockCabinet' && fx.challenge === CHALLENGE) this.unlockCabinet({ silent: !!fx.silent }); });
    b.on('door:unlocked', ({ id }) => {
      if (id !== ITEMS[KEY].opens) return;
      if (this._mark('doorUnlocked')) this.bridge.emit('room_completed', { room: ROOM, challengeId: CHALLENGE });
    });
    b.on('state:changed', ({ kind, room }) => { if (kind === 'room') this.onRoom(room); });
    b.on('pc:desktop', ({ id } = {}) => { if (id === PC) { this._mark('pcBooted'); if (!this.online) this.game.narrate('pc26-offline', { once: true }); } });
  }

  /** Called once the 2026 wing exists. */
  install(world) {
    const p = world.mission2026;
    if (!p) return;
    this.props = p;
    this.world = world;
    const m = this.m;

    // ---- computer (Horizon 26)
    const data = buildComputer2026(this.command);
    const os = new Horizon26OS({
      data, bus: this.bus, state: this.state, audio: this.audio, challenges: this.challenges, settings: this.game.settings,
      siteContext: { online: () => this.online },
      isOnline: () => this.online,
      ai: { provider: this.ai, context: () => this._aiContext(), onCommand: (text) => this._onAICommand(text) },
    });
    this.os = os;
    const screenTex = new ScreenTexture26(p.ws, os);
    const computerMode = new ComputerMode({ root: this.game.ui, camera: this.game.camera, renderer: this.game.renderer, tweener: this.tweener, os, ws: p.ws, settings: this.game.settings, bus: this.bus });
    this.game.registerComputer({ id: PC, os, screenTex, computerMode, ws: p.ws });
    computerMode.el.classList.add('pc26');
    computerMode.el.setAttribute('aria-label', t('obj.computer26'));

    // ---- restore physical state from the save
    if (this.state.isSolved(CHALLENGE) && !m.commandValidated) this.state.markMission(ROOM, 'commandValidated', true);
    if (m.cableConnected) { this.state.markMission(ROOM, 'cableHeld', false); p.layout('connected'); p.router.setOnline(true); }
    else if (m.cableHeld) this._startHolding({ silent: true });
    else { p.layout('loose'); p.router.setOnline(false); }
    p.terminal.setStatus(m.commandValidated ? 'unlocked' : 'locked', m.commandValidated ? null : this.online ? null : 'offline');
    if (m.commandValidated) { this.state.markMission(ROOM, 'cabinetUnlocked', true); p.cabinet.setUnlocked(1); }
    if (m.cabinetOpened) p.cabinet.pivot.rotation.y = CABINET_OPEN_ANGLE;
    if (m.keyCollected || this.state.hasItem(KEY)) { p.key.visible = false; if (!m.keyCollected) this.state.markMission(ROOM, 'keyCollected', true); }
    if (this.state.hasItem(KEY) || m.doorUnlocked) p.keypadStatus?.('unlocked');

    this._register(p);
    world.animate(ROOM, () => this._updateHeldCable());
    this.updateObjective();
  }

  _register(p) {
    const I = this.interactions;
    // Ethernet plug lying on the floor (large invisible proxy around the tiny RJ45 for an easy aim)
    I.register({
      id: 'cable:ethernet', room: ROOM, kind: 'cable', object: p.plug, range: 2.6,
      enabled: () => !this.m.cableConnected && !this.m.cableHeld,
      prompt: () => (this.busy ? null : { action: t('act.pickCable'), name: '' }),
      action: () => this.pickCable(),
      describe2D: () => ({ name: t('obj.cable'), status: this.m.cableConnected ? t('net.plugged') : this.m.cableHeld ? t('cable.held') : t('net.unplugged') }),
    });
    // router LAN port: the right one
    I.register({
      id: 'port:router', room: ROOM, kind: 'port', object: p.router.group, range: 2.4,
      prompt: () => {
        if (this.busy) return null;
        if (this.m.cableHeld) return { action: t('act.plugCable'), name: t('obj.router') };
        if (this.m.cableConnected) return { action: t('act.examine'), name: t('obj.routerOnline') };
        return { action: t('act.examine'), name: t('obj.router') };
      },
      action: () => this.usePort('router'),
      describe2D: () => ({ name: t('obj.router'), status: this.online ? t('net.connected') : t('net.disconnected') }),
    });
    // telephone wall socket: wrong port (teaches RJ45 vs RJ11)
    I.register({
      id: 'port:wall', room: ROOM, kind: 'port', object: p.socket, range: 2.2,
      prompt: () => {
        if (this.busy) return null;
        if (this.m.cableHeld) return { action: t('act.plugCable'), name: t('obj.wallSocket') };
        return { action: t('act.examine'), name: t('obj.wallSocket') };
      },
      action: () => this.usePort('wall'),
      describe2D: () => ({ name: t('obj.wallSocket') }),
    });
    // workstation
    const ws = p.ws;
    I.register({
      id: 'pc26:power', room: ROOM, kind: 'power', object: ws.tower, range: 2.2,
      enabled: () => !this.m.cableHeld,
      prompt: () => ({ action: this.state.computer(PC).powered ? t('act.powerOff') : t('act.powerOn'), name: t('obj.tower26') }),
      action: () => this.game.togglePower(PC),
      describe2D: () => ({ name: t('obj.tower26'), status: this.state.computer(PC).powered ? t('pc.on') : t('pc.off') }),
    });
    for (const [id, obj] of [['pc26:use', ws.monitor], ['pc26:keyboard', ws.keyboard]]) {
      I.register({
        id, room: ROOM, kind: 'computer', object: obj, range: 2.2,
        hidden2D: id === 'pc26:keyboard',
        prompt: () => (this.m.cableHeld ? null : { action: t('act.use'), name: t('obj.computer26') }),
        action: (ctx) => {
          if (!this.state.computer(PC).powered) { this.game.togglePower(PC); }
          this.game.enterComputer(ctx, PC);
        },
        describe2D: () => ({ name: t('obj.computer26'), status: this.online ? t('net.connected') : t('net.disconnected') }),
      });
    }
    // access terminal
    I.register({
      id: 'terminal:2026', room: ROOM, kind: 'terminal', object: p.terminal.group, range: 2.3,
      prompt: () => ({ action: t('act.useTerminal'), name: '' }),
      action: (ctx) => this.game.openTerminal(p.terminal.screen, ctx, this.game.terminalPanel26),
      describe2D: () => ({ name: t('obj.terminal26'), status: this.m.commandValidated ? t('rt.unlocked') : t('rt.locked') }),
    });
    // the key first: its proxy must win over the locker behind it
    I.register({
      id: 'item:' + KEY, room: ROOM, kind: 'item', object: p.key, range: 2.0,
      enabled: () => !!this.m.cabinetOpened && !this.m.keyCollected,
      prompt: () => (this.busy ? null : { action: t('act.pickMapKey'), name: '' }),
      action: () => this.collectKey(),
      describe2D: () => ({ name: tr(ITEMS[KEY].name) }),
    });
    I.register({
      id: 'cabinet:2026', room: ROOM, kind: 'cabinet', object: p.cabinet.group, range: 2.2, passThroughIdle: true,
      prompt: () => {
        if (this.busy) return null;
        if (!this.m.cabinetUnlocked) return { action: t('act.examineLocker'), name: '', locked: true };
        if (!this.m.cabinetOpened) return { action: t('act.openLocker'), name: '' };
        return null;
      },
      action: () => this.useCabinet(),
      describe2D: () => ({ name: t('obj.locker'), status: !this.m.cabinetUnlocked ? t('door.locked') : this.m.cabinetOpened ? t('door.open') : t('door.closed') }),
    });
  }

  // ---------------------------------------------------------------- Ethernet cable
  async pickCable() {
    if (this.busy || this.m.cableHeld || this.m.cableConnected) return;
    this.busy = true;
    const plug = this.props.plug;
    this.audio.play('pickup');
    if (!this.game.settings.get('reducedMotion') && this.game.mode === 'explore') {
      const y0 = plug.position.y;
      await this.tweener.add({ duration: 0.3, ease: Ease.outQuad, onUpdate: (k) => { plug.position.y = y0 + k * 0.25; } });
    }
    this._startHolding();
    this.busy = false;
    this.bridge.emit('object_inspected', { objectId: 'ethernet-cable' });
    this.game.hud.toast(t('toast.cableHeld'), { iconName: 'hint', duration: 3600 });
    this.game.mode2d?.announce?.(t('toast.cableHeld'));
  }

  _startHolding({ silent = false } = {}) {
    this.state.markMission(ROOM, 'cableHeld', true);
    const p = this.props;
    p.plug.visible = false;
    this._heldKey = null;
    this._updateHeldCable(true);
    // the plug shown in the character's right hand (separate viewmodel pass)
    const inHand = rj45Plug(this.game.mats);
    if (inHand.userData.proxy) inHand.remove(inHand.userData.proxy);
    inHand.scale.setScalar(2.4); inHand.rotation.set(-0.3, 0.2, 0);
    const lead = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.25, 8), new THREE.MeshStandardMaterial({ color: 0x3a8fc0, roughness: 0.55 }));
    lead.rotation.x = Math.PI / 2; lead.position.z = 0.15; inHand.add(lead);
    this.game.hands?.hold(inHand);
    if (!silent) this.updateObjective();
  }

  _stopHolding() {
    this.game.hands?.hold(null);
    this.state.markMission(ROOM, 'cableHeld', false);
  }

  /** While held, the cable runs from the tower to the character's hand (tethered). */
  _updateHeldCable(force = false) {
    if (!this.m.cableHeld || !this.props) return;
    const cam = this.game.camera;
    const nic = this.props.nicWorld();
    // returning to the floor when the player walks too far (or leaves the room) — the cable is never lost
    const flat = Math.hypot(cam.position.x - nic.x, cam.position.z - nic.z);
    if (this.game.mode === 'explore' && (flat > CABLE_REACH || this.world.roomAt(cam.position.x, cam.position.z) !== ROOM)) { this.dropCable(true); return; }
    if (this.game.mode !== 'explore' && !force) return;
    const key = `${cam.position.x.toFixed(2)},${cam.position.z.toFixed(2)},${cam.rotation.y.toFixed(2)}`;
    if (!force && key === this._heldKey) return;
    this._heldKey = key;
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion); right.y = 0; right.normalize();
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion); fwd.y = 0; fwd.normalize();
    const hand = cam.position.clone().addScaledVector(right, 0.2).addScaledVector(fwd, 0.35); hand.y = cam.position.y - 0.45;
    const under = new THREE.Vector3(hand.x - fwd.x * 0.25, 0.015, hand.z - fwd.z * 0.25);
    const mid = new THREE.Vector3((nic.x + under.x) / 2, 0.015, (nic.z + under.z) / 2);
    this.props.cable.set([nic, new THREE.Vector3(nic.x, 0.02, nic.z), mid, under, new THREE.Vector3(hand.x, 0.3, hand.z), hand]);
  }

  /** Put the cable back on the floor (too far / leaving the room). */
  dropCable(tooFar = false) {
    if (!this.m.cableHeld) return;
    this._stopHolding();
    this.props.layout('loose');
    this.props.plug.visible = true;
    this.audio.play('plug', { soft: true });
    if (tooFar) this.game.hud.toast(t('toast.cableTooShort'), { kind: 'locked', iconName: 'hint', duration: 3600 });
    this.updateObjective();
  }

  async usePort(which) {
    if (this.busy) return;
    const m = this.m;
    if (!m.cableHeld) {
      const msg = which === 'wall' ? t('toast.wallSocket') : m.cableConnected ? t('toast.routerOnline') : t('toast.routerFree');
      this.game.hud.toast(msg, { iconName: 'hint', duration: 4200 });
      this.game.mode2d?.announce?.(msg);
      return;
    }
    if (which === 'wall') {
      this.audio.play('doorLocked');
      this.state.markMission(ROOM, 'wrongPort', true);
      this.game.hud.toast(t('toast.wrongPort'), { kind: 'locked', iconName: 'lock', duration: 5200 });
      this.game.mode2d?.announce?.(t('toast.wrongPort'));
      return;
    }
    // correct port: animate the plug into LAN 1
    this.busy = true;
    const p = this.props;
    this._stopHolding();
    p.layout('connected');
    const plug = p.plug; const end = plug.position.clone();
    if (!this.game.settings.get('reducedMotion') && this.game.mode === 'explore') {
      const start = end.clone().add(new THREE.Vector3(0, 0, 0.09));
      plug.position.copy(start);
      await this.tweener.add({ duration: 0.45, ease: Ease.inOutQuad, onUpdate: (k) => plug.position.lerpVectors(start, end, k) });
    }
    plug.position.copy(end);
    this.audio.play('plug');
    this._mark('cableConnected');
    this.busy = false;
    // link negotiation: amber → green, then the network is up
    await this.tweener.wait(0.4);
    p.router.setOnline(true);
    p.terminal.setStatus(this.m.commandValidated ? 'unlocked' : 'locked');
    this.os?.refreshNetwork();
    this.bus.emit('pc26:network', { online: true });
    this.bridge.emit('network_connected', { room: ROOM });
    this.game.hud.toast(t('toast.networkUp'), { kind: 'success', iconName: 'unlock', duration: 4200 });
    this.game.mode2d?.announce?.(t('toast.networkUp'));
    this.game.narrate('network-connected', { once: true });
  }

  // ---------------------------------------------------------------- Mnémo AI
  _aiContext() {
    const m = this.m;
    const stage = !this.online ? 'offline' : !m.filesRead ? 'files' : !m.decoded ? 'decode' : !m.aiCommand ? 'ai' : 'terminal';
    return {
      lang: getLanguage(), online: this.online, stage,
      // each hint request escalates one level (persisted): decode1 → decode4
      onHint: () => { const lvl = Math.min(4, (this.m.aiHints || 0) + 1); this.state.markMission(ROOM, 'aiHints', lvl); return lvl; },
      payload: this.os?.data.payload, rot13Of: (s) => rot13(s),
      hints: this.challenges.get(CHALLENGE)?.hints || {},
    };
  }

  /** Deterministic game replies (never delegated to an LLM). */
  _onAICommand(text) {
    const n = normalizeMessage(text);
    if (n === normalizeMessage(this.command)) {
      this._mark('decoded');
      const first = this._mark('aiCommand');
      if (first) this.bridge.emit('ai_command_recognised', { room: ROOM });
      if (this.m.commandValidated) return t('ai.cmdAlready');
      return t('ai.cmdOk');
    }
    return null;
  }

  // ---------------------------------------------------------------- physical chain
  async unlockCabinet({ silent = false } = {}) {
    this.state.markMission(ROOM, 'commandValidated', true);
    const first = this.state.markMission(ROOM, 'cabinetUnlocked', true);
    const p = this.props;
    if (!p) return;
    p.terminal.setStatus('unlocked');
    if (silent || !first) { p.cabinet.setUnlocked(1); this.updateObjective(); return; }
    this.audio.play('latch');
    await this.tweener.add({ duration: 0.45, delay: 0.25, ease: Ease.outBack, onUpdate: (k) => p.cabinet.setUnlocked(k) });
    this.bridge.emit('cabinet_unlocked', { cabinetId: 'cabinet-2026', room: ROOM });
    this.game.hud.toast(t('toast.cabinetUnlocked'), { kind: 'success', iconName: 'unlock', duration: 3600 });
    this.updateObjective();
  }

  async useCabinet() {
    if (this.busy) return;
    const p = this.props;
    if (!this.m.cabinetUnlocked) {
      this.audio.play('doorLocked');
      const z0 = p.cabinet.pivot.rotation.y;
      this.tweener.add({ duration: 0.35, ease: Ease.linear, onUpdate: (k) => { p.cabinet.pivot.rotation.y = z0 - Math.sin(k * 26) * 0.01 * (1 - k); } });
      this.game.hud.toast(t('toast.locker26Locked'), { kind: 'locked', iconName: 'lock', duration: 4200 });
      this.game.mode2d?.announce?.(t('toast.locker26Locked'));
      return;
    }
    if (this.m.cabinetOpened) return;
    this.busy = true;
    this.audio.play('creak', { duration: 0.8, gain: 0.1 });
    const reduced = this.game.settings.get('reducedMotion');
    await this.tweener.add({ duration: reduced ? 0.2 : 1.0, ease: Ease.inOutCubic, onUpdate: (k) => { p.cabinet.pivot.rotation.y = CABINET_OPEN_ANGLE * k; } });
    this.busy = false;
    this._mark('cabinetOpened');
    this.game.mode2d?.announce?.(t('toast.lockerOpened'));
  }

  async collectKey() {
    if (this.busy || this.m.keyCollected || !this.m.cabinetOpened) return;
    this.busy = true;
    const key = this.props.key;
    this.audio.play('pickup');
    if (!this.game.settings.get('reducedMotion') && this.game.mode === 'explore') {
      const y0 = key.position.y;
      await this.tweener.add({ duration: 0.35, ease: Ease.outQuad, onUpdate: (k) => { key.position.y = y0 + k * 0.08; key.rotation.y += 0.05; } });
      key.position.y = y0;
    }
    key.visible = false;
    this.state.addItem(KEY);
    this._mark('keyCollected');
    this.props.keypadStatus?.('unlocked');
    this.busy = false;
    this.bridge.emit('key_collected', { itemId: KEY, room: ROOM });
    this.game.hud.toast(t('toast.mapKeyCollected'), { kind: 'success', iconName: 'key', duration: 3800 });
    this.game.mode2d?.announce?.(t('toast.mapKeyCollected'));
    this.game.narrate('map-key-collected', { once: true });
  }

  onKeyUsed(doorId) {
    if (ITEMS[KEY].opens !== doorId) return;
    this.state.markMission(ROOM, 'keyUsed', true);
  }

  // ---------------------------------------------------------------- objectives
  onRoom(room) {
    if (room === ROOM) {
      if (this.state.markMission(ROOM, 'visited', true)) this.game.narrate('room2026', { once: true });
    } else if (this.m.cableHeld && this.props) {
      this.dropCable(true);
    }
    this.updateObjective(room);
  }

  objectiveFor(room = this.state.get('room')) {
    const m = this.m;
    if (!m.visited) return null;
    if (m.doorUnlocked) return null; // the memory map takes over
    if (m.keyCollected) return 'unlock-map-door';
    if (m.cabinetOpened) return 'take-map-key';
    if (m.commandValidated) return 'open-cabinet-2026';
    if (m.aiCommand) return 'validate-command';
    if (m.decoded) return 'talk-ai';
    if (m.filesRead) return 'decode-command';
    if (m.cableConnected) return 'examine-diagnostics';
    if (m.cableHeld) return 'plug-cable';
    if (room === ROOM) return 'restore-network';
    return null;
  }

  updateObjective(room) {
    const id = this.objectiveFor(room);
    if (id) this.game.setObjective(id);
  }

  hint() {
    const H = this.challenges.get(CHALLENGE)?.hints || {};
    const m = this.m;
    let key;
    if (m.doorUnlocked) key = null;
    else if (m.keyCollected) key = 'door';
    else if (m.cabinetOpened) key = 'key';
    else if (m.commandValidated) key = 'cabinet';
    else if (m.aiCommand || m.decoded) key = m.aiCommand ? 'terminal' : 'ai';
    else if (m.filesRead) {
      const lvl = Math.min(4, (m.hintsDecode || 0) + 1);
      this.state.markMission(ROOM, 'hintsDecode', lvl);
      key = 'decode' + lvl;
    } else if (m.cableConnected) key = 'files';
    else if (m.cableHeld || m.wrongPort) key = 'port';
    else key = 'network';
    return key && H[key] ? tr(H[key]) : null;
  }
}
