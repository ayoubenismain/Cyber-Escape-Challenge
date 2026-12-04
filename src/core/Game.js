import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EventBus } from './EventBus.js';
import { Tweener, Ease } from './Tween.js';
import { storage } from './storage.js';
import { Settings } from '../state/Settings.js';
import { GameState } from '../state/GameState.js';
import { setLanguage, t, tr } from '../i18n/index.js';
import { textureLibrary } from '../assets/textures.js';
import { createMaterials, disposeMaterials } from '../assets/materials.js';
import { CollisionWorld } from '../world/Collision.js';
import { World } from '../world/World.js';
import { DoorController } from '../world/DoorController.js';
import { InteractionManager } from '../interactions/InteractionManager.js';
import { Input } from '../controls/Input.js';
import { FirstPersonController } from '../controls/FirstPersonController.js';
import { AudioManager } from '../audio/AudioManager.js';
import { MuseumBridge, createDevMockAdapter } from '../integration/MuseumBridge.js';
import { ChallengeService } from '../challenges/ChallengeService.js';
import { HUD } from '../ui/HUD.js';
import { LoadingScreen, MainMenu, PauseMenu, SettingsPanel, CompletionPanel, Panel } from '../ui/Menus.js';
import { Inspector, renderJournal } from '../ui/Inspector.js';
import { TouchControls } from '../ui/TouchControls.js';
import { Mode2D } from '../ui/Mode2D.js';
import { el } from '../ui/dom.js';
import { VirtualOS } from '../computer/OS.js';
import { ScreenTexture } from '../computer/ScreenTexture.js';
import { ComputerMode } from '../computer/ComputerMode.js';
import { COMPUTER_2006 } from '../data/computer2006.js';
import { Room2006Mission } from '../challenges/Room2006Mission.js';
import { Room2026Mission } from '../challenges/Room2026Mission.js';
import { MapMission } from '../challenges/MapMission.js';
import { buildWing2046 } from '../world/Wing2046.js';
import { RestorationTerminalPanel } from '../ui/RestorationTerminal.js';
import { NARRATION, OBJECTIVES } from '../data/story.js';
import { DOCUMENTS } from '../data/documents.js';
import { ITEMS } from '../data/items.js';
import { Hands } from '../view/Hands.js';
import { MemoryDirector } from '../story/MemoryRecoveryCinematic.js';
import { buildWing2026 } from '../world/Wing2026.js';
import { modernKey, futureKey } from '../objects/ModernProps.js';
import { antiqueKey } from '../objects/MissionProps.js';

const MENU_CAM = { pos: new THREE.Vector3(0, 1.58, 13.6), look: new THREE.Vector3(0, 2.05, 0) };
const ENTRY_POSE = { x: 0, z: -2.0, yaw: 0, pitch: -0.02 };

/**
 * Orchestrates the whole experience. Modes:
 * loading → menu → cinematic → explore ⇄ (inspect | computer | paused | 2d)
 */
export class Game {
  constructor(container, { adapter = null, config = {} } = {}) {
    this.container = container;
    this.bus = new EventBus();
    this.settings = new Settings(this.bus);
    setLanguage(this.settings.get('language'));
    this.state = new GameState(this.bus);
    this.tweener = new Tweener();
    this.mode = 'loading';
    this.time = 0;
    this.bridge = new MuseumBridge({ bus: this.bus, adapter: adapter || createDevMockAdapter(), config });
    this.challenges = new ChallengeService({ bus: this.bus, state: this.state, bridge: this.bridge });
    this.audio = new AudioManager(this.settings, this.bus);
    this.narrated = new Set();
    this.applyTextSize();
  }

  // =================================================================== setup
  async init() {
    const c = this.container;
    c.classList.add('ce-root');
    this.ui = el('div', { class: 'ui-layer' });
    this.fade = el('div', { class: 'fade-layer' });
    this.loading = new LoadingScreen(this.ui);
    const quality = this.settings.resolvedQuality;
    this.quality = quality;

    // renderer
    try {
      this.renderer = new THREE.WebGLRenderer({ antialias: quality === 'high', powerPreference: 'high-performance' });
    } catch (e) {
      c.append(this.ui);
      this.loading.error(t('error.webgl'));
      this._webglFailed = true;
      return this._initWithout3D();
    }
    const r = this.renderer;
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality === 'high' ? 1.75 : 1.0));
    r.setSize(window.innerWidth, window.innerHeight);
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = quality === 'high';
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.domElement.className = 'gl';
    r.domElement.setAttribute('aria-hidden', 'true');
    c.append(r.domElement, this.fade, this.ui);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(this.settings.get('fov'), window.innerWidth / window.innerHeight, 0.03, 80);
    this.scene.add(this.camera);
    // environment for subtle reflections on glass / metal
    const pmrem = new THREE.PMREMGenerator(r);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.12;
    pmrem.dispose();

    // procedural textures (progress)
    textureLibrary.configure({ size: quality === 'high' ? 1024 : 512, anisotropy: Math.min(8, r.capabilities.getMaxAnisotropy()) });
    await textureLibrary.generateAll((p) => this.loading.progress(p * 0.7, t('loading.textures')));
    this.mats = createMaterials();

    // systems
    this.collision = new CollisionWorld();
    this.interactions = new InteractionManager({ bus: this.bus, collision: this.collision });
    this.input = new Input();
    this.controller = new FirstPersonController({ camera: this.camera, input: this.input, collision: this.collision, settings: this.settings, bus: this.bus });
    this.doors = new DoorController({ bus: this.bus, state: this.state, collision: this.collision, tweener: this.tweener, audio: this.audio, mats: this.mats, interactions: this.interactions });
    this.hands = new Hands({ renderer: r, mats: this.mats, settings: this.settings, bus: this.bus, tweener: this.tweener, controller: this.controller });
    this.hands.resize(window.innerWidth, window.innerHeight);

    const hasSave = GameState.hasSave();
    if (hasSave) this.state.load();
    this.bridge.setSession(this.state.get('sessionId'));

    this.loading.progress(0.75, t('loading.world'));
    await frame();
    this.world = new World({ scene: this.scene, mats: this.mats, collision: this.collision, interactions: this.interactions, doors: this.doors, tweener: this.tweener, audio: this.audio, quality, game: this });
    this.world.buildLighting();
    this.world.buildHall();
    this.loading.progress(0.85);
    await frame();
    this.world.buildCentral();
    this._buildFlashlight();
    this.loading.progress(0.95, t('loading.ready'));

    this._buildUI(hasSave);
    this.mission = new Room2006Mission(this);
    this.mission26 = new Room2026Mission(this);
    this.missions = [this.mission, this.mission26];
    this.onBuild2026 = (world) => this.mission26.install(world);
    this.mapMission = new MapMission(this);
    this.onBuildMap = (world) => this.mapMission.install(world);
    this.onBuild2046 = (world) => buildWing2046(world);
    this.doors.keyHandler = this._keyHandler();
    this.memories = new MemoryDirector(this);
    this.applyEra(this.state.get('era'));
    this._bindInput();
    this._bindEvents();
    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.mode === 'explore') this.pause(); });

    // menu camera
    this.camera.position.copy(MENU_CAM.pos);
    this.camera.lookAt(MENU_CAM.look);
    this.mode = 'menu';
    this.renderer.compile(this.scene, this.camera);
    this.clock = new THREE.Clock();
    this.renderer.setAnimationLoop(() => this.frame());
    await frame();
    this.loading.progress(1);
    this.loading.done();
    this.menu.show();
    // build the 2006 wing while the player looks at the menu (lazy)
    setTimeout(() => this.ensureWing(), 600);
    if (storage.get('resume-after-reload')) { storage.remove('resume-after-reload'); if (hasSave) this.continueGame(); }
    if (this.bridge.config.debug) this.settings.set('showFps', true);
  }

  _initWithout3D() {
    // WebGL unavailable: the accessible 2D mode still allows completing the experience.
    this.mats = null;
    this.ui.append(el('p', { class: 'nogl' }, t('error.webgl2d')));
  }

  ensureWing() {
    if (this.world.rooms['room-2006']) return;
    this.world.buildWing2006();
    this.os = new VirtualOS({
      data: COMPUTER_2006, bus: this.bus, state: this.state, audio: this.audio, challenges: this.challenges, settings: this.settings,
      siteContext: { flag: this.challenges.content('room2006-web').flag },
    });
    const screenTex = new ScreenTexture(this.world.workstation, this.os);
    const computerMode = new ComputerMode({ root: this.ui, camera: this.camera, renderer: this.renderer, tweener: this.tweener, os: this.os, ws: this.world.workstation, settings: this.settings, bus: this.bus });
    this.registerComputer({ id: COMPUTER_2006.id, os: this.os, screenTex, computerMode, ws: this.world.workstation });
    this.mission.install(this.world);
    this.ensureLaterWings();
    this.challenges.replaySolvedEffects();
    this.renderer.compile(this.scene, this.camera);
  }

  /**
   * Lazy loading of the later wings: each one is only built once the player
   * can actually reach it (or a save says they already did).
   */
  ensureLaterWings() {
    if (!this.world?.rooms['room-2006']) return;
    const s = this.state;
    const want2026 = s.hasItem('key_2026_entry') || this.doors.get('left')?.locked === false || ['room-2026', 'memory-map'].includes(s.get('room'));
    if (want2026 && !this.world.rooms['room-2026']) this._buildWing('2026');
    const wantMap = this.world.rooms['room-2026'] && (s.hasItem('key_memory_map') || s.mission('room-2026').cabinetUnlocked || s.get('room') === 'memory-map' || s.mapState().cells.length);
    if (wantMap && !this.world.rooms['memory-map'] && this.onBuildMap) this._buildWing('map');
    const want2046 = s.hasItem('key_2046_entry') || s.get('room') === 'room-2046';
    if (want2046 && !this.world.rooms['room-2046'] && this.onBuild2046) this._buildWing('2046');
  }

  _buildWing(which) {
    const t0 = performance.now();
    if (which === '2026') {
      buildWing2026(this.world);
      this.onBuild2026?.(this.world);
    } else if (which === 'map') this.onBuildMap(this.world);
    else if (which === '2046') this.onBuild2046(this.world);
    this.world.updateVisibility(this._room || this.state.get('room') || 'central');
    this.perf = { ...(this.perf || {}), ['build-' + which]: Math.round(performance.now() - t0) };
    this.bus.emit('world:wing-built', { which });
  }

  /**
   * Multi-computer registry. `this.os / screenTex / computerMode` always point
   * at the computer currently in use (the 2006 one by default) so existing
   * code paths keep working.
   */
  registerComputer(pc) {
    (this.pcs ||= {})[pc.id] = pc;
    const saved = this.state.computer(pc.id);
    if (saved.powered) { pc.os.resume(saved); pc.screenTex.applyOn(); pc.screenTex.update(0, true); }
    if (!this._activePC) this._useComputer(pc.id);
  }

  _useComputer(id) {
    const pc = this.pcs?.[id];
    if (!pc) return null;
    this._activePC = id;
    this.os = pc.os; this.screenTex = pc.screenTex; this.computerMode = pc.computerMode;
    return pc;
  }

  /** Generic key logic: a key opens exactly the door named by its item (data/items.js). */
  _keyHandler() {
    return {
      canUseKeyOn: (cfg) => !!cfg.requiresKey && this.state.hasItem(cfg.requiresKey) && ITEMS[cfg.requiresKey]?.opens === cfg.id,
      onKeyUsed: (doorId) => {
        for (const m of this.missions) m.onKeyUsed?.(doorId);
        this.hands?.gesture('turn');
        const item = Object.keys(ITEMS).find((k) => ITEMS[k].opens === doorId);
        this.bridge.emit('key_used', { itemId: item, doorId });
      },
      keyModel: (cfg) => {
        const model = ITEMS[cfg.requiresKey]?.model;
        const k = model === 'modern' ? modernKey(this.mats, { tag: '' }) : model === 'future' ? futureKey(this.mats) : antiqueKey(this.mats, { tag: '' });
        return k;
      },
    };
  }

  // ---- cinematic mode (movement locked, HUD reduced)
  enterCinematic() {
    this._preCine = this.mode;
    this.mode = 'cinematic';
    this.controller.enabled = false;
    this.interactions.clearTarget();
    this.touch.hide();
    this._unlockPointer();
    this.hud.setMode('cinematic');
  }

  leaveCinematic() {
    if (this.mode !== 'cinematic') return;
    if (this._preCine === '2d') { this.mode = '2d'; return; }
    this.controller.applyCamera();
    this._beginExplore();
  }

  // ---- era-based UI theme (2006 / 2026 / 2046)
  setEra(era) {
    this.state.setEra(era);
    this.applyEra(this.state.get('era'));
  }

  applyEra(era = '2006') {
    if (this.container.dataset.era === era) return;
    this.container.dataset.era = era;
    this.bus.emit('ui:era', { era });
  }

  _buildFlashlight() {
    const spot = new THREE.SpotLight(0xfff0d8, 0, 16, 0.42, 0.6, 1.5);
    spot.position.set(0.18, -0.16, 0.05);
    spot.target.position.set(0.05, -0.05, -3);
    this.camera.add(spot, spot.target);
    this.flashlight = spot;
    const vm = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.016, 0.16, 16), this.mats.brass);
    body.rotation.x = Math.PI / 2; vm.add(body);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.02, 0.05, 18), this.mats.brass);
    head.rotation.x = Math.PI / 2; head.position.z = -0.1; vm.add(head);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.024, 18), new THREE.MeshBasicMaterial({ color: 0xfff3d0 }));
    lens.position.z = -0.126; lens.rotation.y = Math.PI; vm.add(lens);
    for (let i = 0; i < 4; i++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.002, 6, 16), this.mats.bronze); ring.position.z = 0.02 + i * 0.012; vm.add(ring); }
    vm.position.set(0.2, -0.17, -0.36);
    vm.rotation.set(0.05, 0.12, 0);
    vm.visible = false;
    vm.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.renderOrder = 10; } });
    this.camera.add(vm);
    this.flashlightModel = vm;
    this.flashlightOn = false;
  }

  _buildUI(hasSave) {
    const canReturn = !!(this.bridge.config.returnUrl || this.bridge.adapter?.returnToMuseum);
    this.menu = new MainMenu({ root: this.ui, bus: this.bus, hasSave });
    this.hud = new HUD({ root: this.ui, bus: this.bus, settings: this.settings, input: this.input, state: this.state });
    this.pauseMenu = new PauseMenu(this.ui, this.bus, { canReturn });
    this.settingsPanel = new SettingsPanel(this.ui, { settings: this.settings, bus: this.bus });
    this.journal = new Panel(this.ui, { cls: 'journal', title: t('journal.title') });
    this.completion = new CompletionPanel(this.ui, this.bus, { canReturn });
    this.inspector = new Inspector(this.ui, this.bus);
    this.terminalPanel = new RestorationTerminalPanel(this.ui, {
      submit: (answer) => this.challenges.submit('room2006-web', answer),
      isUnlocked: () => !!this.state.mission('room-2006').flagValidated,
      audio: this.audio,
      onStatus: (st) => this.world.mission2006?.terminal.setStatus(st),
    });
    this.terminalPanel.onClose = () => this.bus.emit('inspect:closed', { id: 'terminal' });
    // Room 02 access terminal: needs the simulated network AND Mnémo AI's authorisation
    this.terminalPanel26 = new RestorationTerminalPanel(this.ui, {
      variant: '2026',
      labels: Object.fromEntries(['title', 'archive', 'code', 'wrong', 'accepted', 'cabinetOpen', 'plate'].map((k) => [k, t('rt26.' + k)])),
      submit: async (answer) => {
        const m = this.state.mission('room-2026');
        if (!m.cableConnected) return { ok: false, message: t('rt26.offline') };
        if (!m.aiCommand) return { ok: false, message: t('rt26.noAuth') };
        return this.challenges.submit('room2026-command', answer);
      },
      isUnlocked: () => !!this.state.mission('room-2026').commandValidated,
      audio: this.audio,
      onStatus: (st) => this.world.mission2026?.terminal.setStatus(st, st === 'error' ? 'Commande refusée' : undefined),
    });
    this.terminalPanel26.onClose = () => this.bus.emit('inspect:closed', { id: 'terminal' });
    this.touch = new TouchControls({ root: this.ui, bus: this.bus, controller: this.controller, onTap: (x, y) => this._tap(x, y) });
    this.mode2d = new Mode2D({ root: this.ui, bus: this.bus, state: this.state, interactions: this.interactions, doors: this.doors });
    this.debugEl = el('pre', { class: 'debug-log', hidden: !this.bridge.config.debug });
    this.ui.append(this.debugEl);
  }

  // =================================================================== input
  _bindInput() {
    const I = this.input;
    I.onAction('KeyE', () => { if (this.mode === 'explore') { this.interact(); return true; } return false; });
    I.onAction('KeyF', () => { if (this.mode === 'explore') { this.toggleFlashlight(); return true; } return false; });
    I.onAction('KeyJ', () => { if (this.mode === 'explore') { this.openJournal(); return true; } return false; });
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (this.inspector.isOpen) { this.inspector.close(); return; }
      for (const p of [this.settingsPanel, this.journal, this.completion]) if (p.isOpen) { p.close(); return; }
      if (this.mode === 'computer') { e.preventDefault(); this.exitComputer(); return; }
      if (this.mode === 'explore') { this.pause(); return; }
      if (this.mode === 'paused') { this.resume(); return; }
    });
    this.renderer.domElement.addEventListener('click', () => {
      if (this.mode === 'explore' && !this.settings.isTouch) this._lockPointer();
    });
    document.addEventListener('pointerlockchange', () => {
      const locked = document.pointerLockElement === this.renderer.domElement;
      this.ui.classList.toggle('locked', locked);
      if (!locked && this.mode === 'explore' && !this._ignoreUnlock && !this.settings.isTouch) this.pause();
      this._ignoreUnlock = false;
    });
    this.bus.on('input:interact', () => this.interact());
    this.bus.on('input:flashlight', () => this.toggleFlashlight());
  }

  _lockPointer() {
    try {
      const p = this.renderer.domElement.requestPointerLock?.();
      p?.catch?.(() => {});
    } catch { /* ignore */ }
  }

  _unlockPointer() {
    if (document.pointerLockElement) { this._ignoreUnlock = true; document.exitPointerLock(); }
  }

  _tap(x, y) {
    if (this.mode !== 'explore') return;
    const ndc = { x: (x / window.innerWidth) * 2 - 1, y: -(y / window.innerHeight) * 2 + 1 };
    const item = this.interactions.pick(this.camera, ndc);
    if (item && item.prompt?.()) this.interactions.trigger(item.id, { mode: '3d' });
  }

  // =================================================================== events
  _bindEvents() {
    const b = this.bus;
    b.on('menu:start', () => this.startNew());
    b.on('menu:continue', () => this.continueGame());
    b.on('ui:settings', () => this.settingsPanel.open());
    b.on('ui:journal', () => this.openJournal());
    b.on('ui:pause', () => this.pause());
    b.on('ui:mode2d', () => this.enter2D());
    b.on('mode2d:exit', () => this.exit2D());
    b.on('mode2d:room', ({ room }) => this._onRoomChange(room)); // same lifecycle + narration as 3D
    b.on('pause:resume', () => this.resume());
    b.on('pause:closed', () => { if (this.mode === 'paused' && !this.settingsPanel.isOpen && !this.journal.isOpen) this.resume(); });
    b.on('pause:restart', () => { this.state.reset(); location.reload(); });
    b.on('pause:quit', () => { this.state.setPlayer(this.controller.getPose()); location.reload(); });
    b.on('pause:museum', () => this.bridge.returnToMuseum());
    b.on('bridge:no-return', () => this.hud.toast(t('toast.noReturn')));
    b.on('inspect:closed', (e) => this._endInspect(e));
    b.on('player:step', ({ run }) => this.audio.play('footstep', { run }));
    b.on('ui:language', () => {
      if (this.mode !== 'menu') this.state.setPlayer(this.controller.getPose());
      storage.set('resume-after-reload', this.mode !== 'menu');
      setTimeout(() => location.reload(), 150);
    });
    b.on('settings:changed', ({ key, value }) => {
      if (key === 'fov') { this.camera.fov = value; this.camera.updateProjectionMatrix(); }
      if (key === 'textSize') this.applyTextSize();
      if (key === 'quality') this.hud.toast(t('toast.qualityReload'));
      if (key === 'showHands') this.flashlightModel.visible = this.flashlightOn && value === false;
    });
    b.on('door:locked', ({ hint }) => {
      this.hud.toast(hint, { kind: 'locked', iconName: 'lock', duration: 5200 });
      this.narrate('locked', { once: true });
    });
    b.on('door:unlocked', ({ id }) => {
      this.bridge.emit('door_unlocked', { doorId: id });
      this.hud.toast(t('toast.doorUnlocked'), { kind: 'success', iconName: 'unlock' });
      this.mode2d.announce(t('toast.doorUnlocked'));
    });
    b.on('challenge:effect', (fx) => {
      if (fx.silent) return;
      if (fx.type === 'restoreMemory') { this.bridge.emit('memory_restored', { memory: fx.memory }); this.hud.toast(t('toast.memoryRestored'), { kind: 'success', iconName: 'hourglass', duration: 5000 }); }
      if (fx.type === 'narrate') this.narrate(fx.line);
    });
    b.on('clue:discovered', ({ id }) => {
      if (id.startsWith('pc:')) this.hud.toast(t('toast.clue') + ' — ' + t('journal.' + id), { iconName: 'journal' });
    });
    // computer
    b.on('pc:request-exit', () => this.exitComputer());
    b.on('pc:request-power-off', () => { if (this.os.phase !== 'off') this.togglePower(this._activePC); });
    b.on('pc:toggle-power', () => this.togglePower(this._activePC));
    b.on('pc:desktop', (e) => { if (!e?.id || e.id === 'pc-2006') this.narrate('booted', { once: true }); });
    b.on('interaction:prompt', (p) => { if (p?.id === 'doc:wall-note') this.mission.notePointed(); });
    b.on('ui:hint', () => this.showHint());
    b.on('ui:inventory-item', ({ id }) => this.inspector.openItem(id));
    b.on('state:changed', ({ kind }) => {
      if (kind === 'inventory' || kind === 'mission') this.hud.refresh();
      if (kind === 'inventory' || kind === 'door' || kind === 'mission') this.ensureLaterWings();
    });
    b.on('bridge:event', (evt) => {
      if (!this.debugEl.hidden) this.debugEl.textContent = this.bridge.log.slice(-8).map((e) => `${e.at.slice(11, 19)} ${e.type} ${JSON.stringify(e.payload)}`).join('\n');
    });
  }

  applyTextSize() { document.documentElement.classList.toggle('text-large', this.settings.get('textSize') === 'large'); }

  // =================================================================== flow
  async startNew() {
    if (this.mode !== 'menu') return;
    this.audio.unlock();
    this.audio.startAmbience();
    if (GameState.hasSave()) { this.state.reset(); this.bridge.config.sessionId = null; this.bridge.setSession(this.state.get('sessionId')); }
    this.state.set('startedAt', Date.now());
    this.bridge.emit('challenge_started', { resumed: false });
    this.ensureWing();
    this.mode = 'cinematic';
    this.hud.setMode('cinematic');
    const reduced = this.settings.get('reducedMotion');
    this.narrate('intro');
    if (reduced) {
      await this.menu.hide({ animate: false });
      await this._fadeTo(1, 0.4);
      this.doors.get('entrance') && this.doors._setOpenImmediate(this.doors.get('entrance'), true);
      this.controller.setPose(ENTRY_POSE);
      await this._fadeTo(0, 0.6);
    } else {
      const menuHidden = this.menu.hide();
      await this._cinematicEntry();
      await menuHidden;
    }
    this.state.set('entered', true);
    this.state.setDoor('entrance', { open: true, locked: false });
    this.setObjective('explore');
    this._beginExplore();
    this.hud.showControlsHint(this.settings.isTouch);
  }

  async _cinematicEntry() {
    const cam = this.camera;
    const look = MENU_CAM.look.clone();
    const p0 = cam.position.clone();
    const p1 = new THREE.Vector3(0, 1.62, 2.9);
    const lookAt = (target) => { cam.lookAt(target); };
    const door = this.doors.get('entrance');
    // 1) slow approach to the closed door
    const approach = this.tweener.add({ duration: 5.2, ease: Ease.inOutSine, onUpdate: (k) => { cam.position.lerpVectors(p0, p1, k); lookAt(look.clone().lerp(new THREE.Vector3(0, 1.75, 0), k)); } });
    // 2) door opens near the end of the approach
    const opening = (async () => { await this.tweener.wait(3.9); await this.doors.open('entrance', { duration: 2.6 }); })();
    await approach;
    await this.tweener.wait(1.1);
    // 3) step through the doorway into the room of three doors
    const p2 = new THREE.Vector3(ENTRY_POSE.x, 1.62, ENTRY_POSE.z);
    const lk0 = new THREE.Vector3(0, 1.75, 0), lk1 = new THREE.Vector3(0, 1.55, -13);
    await this.tweener.add({ duration: 3.6, ease: Ease.inOutSine, onUpdate: (k) => { cam.position.lerpVectors(p1, p2, k); lookAt(lk0.clone().lerp(lk1, Math.min(1, k * 1.3))); } });
    await opening;
    this.controller.syncFromCamera();
    this.controller.setPose({ ...ENTRY_POSE, yaw: this.controller.yaw, pitch: this.controller.pitch });
  }

  continueGame() {
    if (this.mode !== 'menu') return;
    this.audio.unlock();
    this.audio.startAmbience();
    this.ensureWing();
    this.bridge.emit('challenge_started', { resumed: true });
    this.menu.hide({ animate: false });
    const ent = this.doors.get('entrance'); if (ent) this.doors._setOpenImmediate(ent, true);
    const p = this.state.get('player');
    this.controller.setPose(p || ENTRY_POSE);
    if (Object.keys(this.pcs || {}).some((id) => this.state.computer(id).powered)) this.audio.startComputerHum();
    this._fadeTo(1, 0).then(() => this._fadeTo(0, 0.8));
    this._beginExplore();
    this.mapMission._setHUDVisible(this.state.get('room') === 'memory-map');
    if (this.state.mapState().completed && !this.state.mapState().returned) this.mapMission.resume();
    else this.memories.resumePending();
  }

  _beginExplore() {
    this.mode = 'explore';
    this.controller.enabled = true;
    this.interactions.enabled = true;
    this.input.setEnabled(true);
    this.hud.show(); this.hud.setMode('explore');
    if (this.settings.isTouch) this.touch.show();
    else this._lockPointer();
  }

  pause() {
    if (this.mode !== 'explore') return;
    this.mode = 'paused';
    this.controller.enabled = false;
    this.input.setEnabled(false);
    this.touch.hide();
    this._unlockPointer();
    this.state.setPlayer(this.controller.getPose());
    this.hud.setMode('paused');
    this.pauseMenu.open();
  }

  resume() {
    if (this.mode !== 'paused') return;
    this.pauseMenu.el.hidden = true; this.pauseMenu._release?.();
    this.controller.input.consumeMouse();
    this._beginExplore();
  }

  openJournal() {
    renderJournal(this.journal, this.state, (id) => { this.journal.close(); this.inspector.open(id); }, {
      onItem: (id, opts) => { this.journal.close(); this.inspector.openItem(id, opts); },
      onHint: () => { this.journal.close(); this.showHint(); },
    });
    if (this.mode === 'explore') { this._unlockPointer(); this.controller.enabled = false; this.journal.onClose = () => { if (this.mode === 'explore') { this.controller.enabled = true; if (!this.settings.isTouch) this._lockPointer(); } }; }
    else this.journal.onClose = null;
    this.journal.open();
  }

  interact() {
    if (this.mode !== 'explore') return;
    this.interactions.interact({ mode: '3d' });
  }

  toggleFlashlight() {
    this.flashlightOn = !this.flashlightOn;
    this.flashlight.intensity = this.flashlightOn ? 14 : 0;
    const handsOn = this.settings.get('showHands') !== false;
    this.flashlightModel.visible = this.flashlightOn && !handsOn;
    this.hands.setFlashlight(this.flashlightOn);
    this.audio.play('flashlight');
    this.touch.setFlashlight(this.flashlightOn);
  }

  // =================================================================== documents
  async inspectDocument(docId, object, ctx = { mode: '3d' }) {
    const doc = DOCUMENTS[docId];
    if (!doc) return;
    this.audio.play('paper');
    const first = this.state.markInspected('doc:' + docId);
    if (doc.clue && this.state.addClue(doc.clue)) this.hud.toast(t('toast.journalAdded'), { iconName: 'journal', duration: 2600 });
    if (first) this.bridge.emit('object_inspected', { objectId: docId });
    if (ctx.mode === '2d' || this.mode !== 'explore') { this.inspector.open(docId); this._inspectFrom = ctx.mode === '2d' ? '2d' : this.mode; return; }
    this.mode = 'inspect';
    this._inspectFrom = 'explore';
    this.controller.enabled = false;
    this.interactions.clearTarget();
    this.touch.hide();
    this._unlockPointer();
    this.hud.setMode('inspect');
    // lean towards the object (bring it into reading position)
    const target = new THREE.Vector3(); object.getWorldPosition(target);
    const from = this.camera.position.clone(), fromQ = this.camera.quaternion.clone();
    const dir = target.clone().sub(from); const dist = dir.length();
    const to = from.clone().addScaledVector(dir.normalize(), Math.min(0.35, Math.max(0, dist - 0.6)));
    const m = new THREE.Matrix4().lookAt(to, target, new THREE.Vector3(0, 1, 0));
    const toQ = new THREE.Quaternion().setFromRotationMatrix(m);
    this._inspectReturn = { from, fromQ };
    if (!this.settings.get('reducedMotion')) await this.tweener.add({ duration: 0.5, ease: Ease.inOutQuad, onUpdate: (k) => { this.camera.position.lerpVectors(from, to, k); this.camera.quaternion.slerpQuaternions(fromQ, toQ, k); } });
    this.inspector.open(docId);
  }

  /** Physical restoration terminal: lean towards the device, then show its close-up interface. */
  async openTerminal(object, ctx = { mode: '3d' }, panel = this.terminalPanel) {
    this.audio.play('termKey');
    if (ctx.mode === '2d' || this.mode !== 'explore') { this._inspectFrom = ctx.mode === '2d' ? '2d' : this.mode; panel.open(); return; }
    this.mode = 'inspect';
    this._inspectFrom = 'explore';
    this.controller.enabled = false;
    this.interactions.clearTarget();
    this.touch.hide();
    this._unlockPointer();
    this.hud.setMode('inspect');
    const target = new THREE.Vector3(); object.getWorldPosition(target);
    const from = this.camera.position.clone(), fromQ = this.camera.quaternion.clone();
    const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(object.getWorldQuaternion(new THREE.Quaternion()));
    const to = target.clone().addScaledVector(normal, 0.62); to.y = Math.max(1.35, target.y - 0.02);
    const toQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(to, target, new THREE.Vector3(0, 1, 0)));
    this._inspectReturn = { from, fromQ };
    if (!this.settings.get('reducedMotion')) await this.tweener.add({ duration: 0.7, ease: Ease.inOutQuad, onUpdate: (k) => { this.camera.position.lerpVectors(from, to, k); this.camera.quaternion.slerpQuaternions(fromQ, toQ, k); } });
    panel.open();
  }

  /** Optional, on-request contextual hint from Mnémo (never pushed automatically). */
  showHint() {
    const room = this.state.get('room');
    let text = null;
    if (['room-2026', 'memory-map'].includes(room) || (this.state.mission('room-2006').doorUnlocked && this.state.mission('room-2026').visited && !this.state.mission('room-2026').doorUnlocked)) text = (room === 'memory-map' && this.mapMission?.hint()) || this.mission26.hint();
    else if (room === 'room-2006' || this.state.get('inventory').length || this.state.mission('room-2006').visited) text = this.mission.hint();
    const line = text || t('hint.none');
    this.state.markMission('room-2006', 'hintsUsed', (this.state.mission('room-2006').hintsUsed || 0) + 1);
    this.hud.subtitle([{ speaker: 'Mnémo', text: line }], (l) => this.audio.play('mnemo', { length: l.text.length / 40 }));
    if (this.mode2d.isOpen) this.mode2d.showHint(line);
    if (this.pauseMenu.isOpen) this.pauseMenu.close();
  }

  async _endInspect({ id } = {}) {
    if (id !== 'terminal' && id !== 'item') this.audio.play('paper');
    if (this._inspectFrom !== 'explore' || this.mode !== 'inspect') return;
    const r = this._inspectReturn;
    if (r && !this.settings.get('reducedMotion')) {
      const p = this.camera.position.clone(), q = this.camera.quaternion.clone();
      await this.tweener.add({ duration: 0.4, ease: Ease.inOutQuad, onUpdate: (k) => { this.camera.position.lerpVectors(p, r.from, k); this.camera.quaternion.slerpQuaternions(q, r.fromQ, k); } });
    }
    this.controller.applyCamera();
    this._beginExplore();
  }

  // =================================================================== computer
  togglePower(id = this._activePC) {
    this.ensureWing();
    const pc = this._useComputer(id || 'pc-2006');
    const os = this.os;
    this.audio.play('powerButton');
    const btn = pc.ws.powerButton;
    this.tweener.add({ duration: 0.25, ease: Ease.linear, onUpdate: (k) => { btn.position.z = btn.userData.z0 ?? (btn.userData.z0 = btn.position.z); btn.position.z = btn.userData.z0 - Math.sin(k * Math.PI) * 0.005; } });
    if (os.phase === 'off') {
      if (pc.ws.kind !== 'modern') setTimeout(() => this.audio.play('crtOn'), 250);
      this.audio.startComputerHum();
      this.screenTex.applyOn();
      os.powerOn();
      this.bridge.emit('computer_activated', { computerId: os.id });
      this.hud.toast(t('toast.pcOn'), { iconName: 'power', duration: 2400 });
    } else {
      os.powerOff();
      this.audio.stopLoop('hum');
      this.screenTex.applyOff();
    }
  }

  async enterComputer(ctx = { mode: '3d' }, id = 'pc-2006') {
    this.ensureWing();
    if (this.mode === 'computer') return;
    this._useComputer(id);
    const from2d = ctx.mode === '2d';
    this._computerFrom = from2d ? '2d' : 'explore';
    this.mode = 'computer';
    this.controller.enabled = false;
    this.interactions.clearTarget();
    this.touch.hide();
    this._unlockPointer();
    this.hud.setMode('computer');
    await this.computerMode.enter({ reducedMotion: this.settings.get('reducedMotion'), mode: from2d ? '2d' : '3d' });
  }

  async exitComputer() {
    if (this.mode !== 'computer') return;
    await this.computerMode.exit({ reducedMotion: this.settings.get('reducedMotion') });
    if (this._computerFrom === '2d') { this.mode = '2d'; this.mode2d.render(); return; }
    this.controller.applyCamera();
    this._beginExplore();
  }

  // =================================================================== 2D mode
  enter2D() {
    if (this.mode === 'menu') { this.audio.unlock(); this.ensureWing(); this.menu.hide({ animate: false }); if (!this.state.get('entered')) { this.state.set('entered', true); this.bridge.emit('challenge_started', { resumed: false, mode: '2d' }); this.setObjective('explore'); } const ent = this.doors.get('entrance'); if (ent) this.doors._setOpenImmediate(ent, true); }
    if (this.pauseMenu.isOpen) { this.pauseMenu.el.hidden = true; this.pauseMenu._release?.(); }
    this.ensureWing();
    this.mode = '2d';
    this.controller.enabled = false;
    this._unlockPointer();
    this.touch.hide();
    this.hud.hide();
    // The saved room is kept current by both 3D movement and 2D navigation.
    const room = this.state.get('room') || this.world.roomAt(this.controller.pos.x, this.controller.pos.z);
    this.mode2d.open(this.state.get('entered') ? (room === 'hall' ? 'central' : room) : 'hall');
  }

  exit2D() {
    this.mode2d.close();
    // place the player in the room selected in 2D
    const spots = { hall: { x: 0, z: 6, yaw: 0 }, central: { x: 0, z: -4, yaw: 0 }, 'room-2006': { x: -0.6, z: -20.6, yaw: 0.25 }, 'room-2026': { x: -8.4, z: -17.5, yaw: 0 }, 'memory-map': { x: -13.2, z: -18, yaw: Math.PI / 2 }, 'room-2046': { x: 8, z: -17.5, yaw: 0 } };
    this.controller.setPose(spots[this.mode2d.room] || spots.central);
    if (this.state.get('entered')) this._beginExplore();
    else { this.mode = 'menu'; this.menu.show(); this.camera.position.copy(MENU_CAM.pos); this.camera.lookAt(MENU_CAM.look); }
  }

  // =================================================================== story
  setObjective(id) {
    const order = OBJECTIVES.map((o) => o.id);
    const cur = order.indexOf(this.state.get('objective'));
    if (order.indexOf(id) <= cur) return;
    this.state.set('objective', id);
    this.hud.refresh();
  }

  narrate(key, { once = false } = {}) {
    const done = this.state.get('flags')?.narrated || [];
    if (once && (this.narrated.has(key) || done.includes(key))) return;
    this.narrated.add(key);
    if (once) this.state.set('flags', { ...(this.state.get('flags') || {}), narrated: [...new Set([...done, key])] });
    const lines = NARRATION[key];
    if (!lines) return;
    this.hud.subtitle(lines.map((l) => ({ speaker: 'Mnémo', text: tr(l) })), (l) => this.audio.play('mnemo', { length: l.text.length / 40 }));
  }

  _complete() {
    this.state.set('completed', true);
    this.bridge.emit('mission_completed', { challenges: Object.keys(this.state.get('challenges')) });
    setTimeout(() => {
      if (this.mode === 'explore') { this._unlockPointer(); this.controller.enabled = false; }
      this.completion.onClose = () => { if (this.mode === 'explore') { this.controller.enabled = true; if (!this.settings.isTouch) this._lockPointer(); } };
      this.completion.open();
    }, 1800);
  }

  _onRoomChange(room) {
    this.state.setRoom(room);
    this.bridge.emit('room_entered', { room });
    if (room === 'central') this.narrate('central', { once: true });
    if (room === 'room-2006') this.narrate('room2006', { once: true });
    this.mission.onRoom(room); // also covers a reload inside the room (no state change event)
  }

  _fadeTo(v, dur) {
    this.fade.style.transition = `opacity ${dur}s ease`;
    this.fade.style.opacity = v;
    return new Promise((r) => setTimeout(r, dur * 1000 + 20));
  }

  // =================================================================== loop
  frame() {
    const dt = Math.min(0.05, this.clock.getDelta());
    this.time += dt;
    this.tweener.update(dt);
    if (this.mode === 'menu') {
      // slow breathing drift on the title composition
      const k = this.settings.get('reducedMotion') || !this.settings.get('cameraEffects') ? 0 : 1;
      this.camera.position.set(MENU_CAM.pos.x + Math.sin(this.time * 0.13) * 0.12 * k, MENU_CAM.pos.y + Math.sin(this.time * 0.21) * 0.03 * k, MENU_CAM.pos.z);
      this.camera.lookAt(MENU_CAM.look);
    }
    if (this.mode === 'explore') {
      this.controller.update(dt);
      this.interactions.update(this.camera);
      const room = this.world.roomAt(this.controller.pos.x, this.controller.pos.z);
      if (room !== this._room) { this._room = room; this._onRoomChange(room); this.world.updateVisibility(room); }
      this._saveT = (this._saveT || 0) + dt;
      if (this._saveT > 3) { this._saveT = 0; this.state.setPlayer(this.controller.getPose()); }
    } else if (this.mode === 'menu' || this.mode === 'cinematic') {
      this.world.updateVisibility(this.camera.position.z > -0.3 ? 'hall' : 'central');
    }
    this.world.update(dt, this.time);
    for (const pc of Object.values(this.pcs || {})) pc.screenTex.update(dt);
    if (this.mode === 'computer' && this.computerMode.active && !this.computerMode.compact) this.computerMode.layout();
    this.hands.update(dt, { active: this.mode === 'explore', time: this.time });
    if (this.mode !== '2d' || !this._skip2DRender) { this.renderer.render(this.scene, this.camera); if (this.mode === 'explore' || this.mode === 'cinematic') this.hands.render(); }
    this._stats(dt);
  }

  _stats(dt) {
    this._fpsAcc = (this._fpsAcc || 0) + dt; this._fpsN = (this._fpsN || 0) + 1;
    if (this._fpsAcc >= 1) {
      const fps = this._fpsN / this._fpsAcc;
      const info = this.renderer.info.render;
      this.lastStats = { fps: Math.round(fps), ms: +(1000 / fps).toFixed(1), calls: info.calls, triangles: info.triangles, quality: this.quality };
      this.hud.setFps(`${Math.round(fps)} fps · ${(1000 / fps).toFixed(1)} ms · ${info.calls} draws · ${(info.triangles / 1000).toFixed(0)}k tris · ${this.quality}`);
      this._fpsAcc = 0; this._fpsN = 0;
    }
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.hands?.resize(w, h);
    this.computerMode?.layout();
  }

  dispose() {
    this.renderer?.setAnimationLoop(null);
    window.removeEventListener('resize', this._onResize);
    this.input?.dispose();
    this.audio.dispose();
    this.bridge.dispose();
    for (const pc of Object.values(this.pcs || {})) pc.computerMode.dispose();
    this.scene?.traverse((o) => { o.geometry?.dispose?.(); });
    disposeMaterials();
    textureLibrary.dispose();
    this.renderer?.dispose();
    this.container.replaceChildren();
    this.bus.clear();
  }
}

function frame() { return new Promise((r) => requestAnimationFrame(() => r())); }
