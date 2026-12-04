import { el } from '../ui/dom.js';
import { APPS } from './apps.js';
import { VirtualFS } from './VirtualFS.js';
import { osIcon, CURSOR_URL, CURSOR_HAND } from './icons.js';
import { t, tr, getLanguage } from '../i18n/index.js';

const h = (html) => { const d = document.createElement('span'); d.innerHTML = html; return d.firstChild; };

/**
 * "Horizon XP" — fictional mid-2000s desktop simulated in HTML.
 * Phases: off → post (BIOS) → logo → login → desktop.
 * The same instance is shown on the 3D monitor overlay and in 2D mode.
 */
export class VirtualOS {
  constructor({ data, bus, state, audio, challenges, settings, siteContext = {} }) {
    this.siteContext = siteContext; // values injected into simulated pages (e.g. the Room 01 flag)
    this.data = data; this.bus = bus; this.state = state; this.audio = audio; this.challenges = challenges; this.settings = settings;
    this.id = data.id;
    const saved = state.computer(this.id);
    this.fs = new VirtualFS(data.fs, saved.files || (saved.files = {}));
    this.terminalCommands = {};
    this.windows = [];
    this.z = 10;
    this.phase = 'off';
    this.compact = false;
    this.bootStart = 0;
    this.root = el('div', { class: 'os', 'data-phase': 'off' });
    this.root.style.setProperty('--os-cursor', CURSOR_URL);
    this.root.style.setProperty('--os-hand', CURSOR_HAND);
    this._buildScreens();
    this.version = 0; // bumped on visual changes (for the 3D screen texture)
  }

  // ---------------------------------------------------------------- api for apps
  sound(n) { this.audio.play(n); }
  persist() { this.state.patchComputer(this.id, { files: this.fs.overrides }); }
  clue(id) { if (this.state.addClue(id)) this.bus.emit('pc:clue', { id }); }
  /** Called by apps when a file's content is shown (notepad, `type`). */
  fileOpened(path, node) {
    if (node.clue) this.clue(node.clue);
    this.bus.emit('pc:file', { path, clue: node.clue || null });
  }
  clockString(full) {
    const base = new Date(this.data.date).getTime() + (performance.now() - this.bootStart);
    const d = new Date(base);
    const hm = d.toLocaleTimeString(getLanguage(), { hour: '2-digit', minute: '2-digit' });
    return full ? d.toLocaleDateString(getLanguage(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ' ' + hm : hm;
  }
  alert(title, message, iconName = 'info') {
    const ok = el('button', { class: 'os-btn primary', type: 'button' }, 'OK');
    const w = this._createWindow({ title, icon: iconName, el: el('div', { class: 'os-dialog' }, h(osIcon(iconName)), el('p', {}, message), el('div', { class: 'os-dialog-actions' }, ok)), w: 340, h: 150, dialog: true });
    ok.addEventListener('click', () => w.close());
    this.sound(iconName === 'warn' ? 'osError' : 'uiClick');
    setTimeout(() => ok.focus(), 20);
  }

  // ---------------------------------------------------------------- screens
  _buildScreens() {
    this.post = el('div', { class: 'os-post', 'aria-hidden': 'true' });
    this.logo = el('div', { class: 'os-logo' },
      el('div', { class: 'os-logo-mark' }, el('span', { class: 'q q1' }), el('span', { class: 'q q2' }), el('span', { class: 'q q3' }), el('span', { class: 'q q4' })),
      el('div', { class: 'os-logo-name' }, el('b', {}, 'Horizon'), el('sup', {}, 'XP')),
      el('div', { class: 'os-logo-ed' }, tr(this.data.edition)),
      el('div', { class: 'os-logo-bar' }, el('span'), el('span'), el('span')),
      el('div', { class: 'os-logo-foot' }, '© Horizon Systems (fictif)'));
    this.loginPwd = el('input', { type: 'password', class: 'os-input', 'aria-label': t('os.password'), autocomplete: 'off' });
    this.loginMsg = el('div', { class: 'login-msg', role: 'status', 'aria-live': 'polite' });
    const go = el('button', { class: 'login-go', type: 'button', 'aria-label': t('os.login') }, '➜');
    const tryLogin = () => {
      const ok = !this.data.login?.required || this.loginPwd.value === this.data.login.password;
      if (ok) { this.clue('pc:login'); this._welcome(); }
      else { this.loginMsg.textContent = t('os.badPassword') + ' ' + tr(this.data.login.hint); this.sound('osError'); this.loginPwd.select(); }
    };
    go.addEventListener('click', tryLogin);
    this.loginPwd.addEventListener('keydown', (e) => { this.sound('key'); if (e.key === 'Enter') tryLogin(); });
    this.loginUser = el('div', { class: 'login-user' }, h(osIcon('user')), el('div', {}, el('div', { class: 'login-name' }, this.data.user), el('div', { class: 'login-pwd' }, this.loginPwd, go), this.loginMsg));
    this.login = el('div', { class: 'os-login' },
      el('div', { class: 'login-top' }), el('div', { class: 'login-mid' },
        el('div', { class: 'login-left' }, el('div', { class: 'os-logo-name small' }, el('b', {}, 'Horizon'), el('sup', {}, 'XP')), el('p', {}, t('os.loginPrompt'))),
        el('div', { class: 'login-sep' }), el('div', { class: 'login-right' }, this.loginUser)),
      el('div', { class: 'login-bottom' }, el('button', { class: 'os-shutdown', type: 'button', onclick: () => this.bus.emit('pc:request-power-off') }, h(osIcon('power')), t('os.shutdown'))));
    this.welcome = el('div', { class: 'os-welcome' }, el('span', {}, t('os.welcome')));
    // desktop
    this.icons = el('div', { class: 'os-icons', role: 'list' });
    this.winLayer = el('div', { class: 'os-windows' });
    this.taskButtons = el('div', { class: 'os-taskbtns' });
    this.clock = el('div', { class: 'os-clock' });
    this.startBtn = el('button', { class: 'os-start', type: 'button', 'aria-haspopup': 'menu', onclick: (e) => { e.stopPropagation(); this.toggleStart(); } }, el('span', { class: 'os-start-flag' }), el('i', {}, t('os.start')));
    this.startMenu = this._buildStartMenu();
    this.desktop = el('div', { class: 'os-desktop' },
      el('div', { class: 'os-wallpaper' }), this.icons, this.winLayer, this.startMenu,
      el('div', { class: 'os-taskbar' }, this.startBtn, this.taskButtons, el('div', { class: 'os-tray' }, el('span', { class: 'tray-ico', title: 'Réseau' }, '🖧'), el('span', { class: 'tray-ico', title: 'Volume' }, '🔈'), this.clock)));
    this.desktop.addEventListener('pointerdown', (e) => { if (!this.startMenu.contains(e.target) && e.target !== this.startBtn) this.startMenu.hidden = true; });
    this.skip = el('button', { class: 'os-skip', type: 'button', onclick: () => this.skipBoot() }, t('os.skip') + ' ›');
    this.offScreen = el('div', { class: 'os-off' }, el('p', {}, t('os.offHint')));
    this.root.append(this.offScreen, this.post, this.logo, this.login, this.welcome, this.desktop, this.skip);
    this._renderIcons();
  }

  _buildStartMenu() {
    const item = (iconName, label, fn) => el('button', { class: 'sm-item', type: 'button', role: 'menuitem', onclick: () => { this.startMenu.hidden = true; fn(); } }, h(osIcon(iconName)), el('span', {}, label));
    const apps = this.data.desktop.filter((d) => d.id !== 'trash');
    return el('div', { class: 'os-startmenu', role: 'menu', hidden: true },
      el('div', { class: 'sm-head' }, h(osIcon('user')), el('b', {}, this.data.user)),
      el('div', { class: 'sm-cols' },
        el('div', { class: 'sm-left' }, ...apps.map((d) => item(d.icon, tr(d.label), () => this.openApp(d.app, d.args)))),
        el('div', { class: 'sm-right' },
          item('folder', t('os.mydocs'), () => this.openApp('explorer', { path: 'C:/Documents/archiviste' })),
          item('computer', t('os.mycomputer'), () => this.openApp('explorer', { path: 'C:/' })),
          item('info', t('os.helpItem'), () => this.alert(t('os.helpItem'), t('os.helpText'), 'info')))),
      el('div', { class: 'sm-foot' },
        item('logout', t('os.leave'), () => this.bus.emit('pc:request-exit')),
        item('power', t('os.shutdown'), () => this.bus.emit('pc:request-power-off'))));
  }

  toggleStart() { this.startMenu.hidden = !this.startMenu.hidden; this.sound('uiClick'); if (!this.startMenu.hidden) this.startMenu.querySelector('button')?.focus(); }

  _renderIcons() {
    this.icons.replaceChildren(...this.data.desktop.map((d) => {
      const b = el('button', { class: 'os-icon', type: 'button', role: 'listitem' }, h(osIcon(d.icon)), el('span', {}, tr(d.label)));
      const open = () => { this.sound('uiClick'); this.openApp(d.app, d.args); };
      b.addEventListener('dblclick', open);
      b.addEventListener('click', () => { if (this.compact) open(); else { this.icons.querySelectorAll('.sel').forEach((x) => x.classList.remove('sel')); b.classList.add('sel'); } });
      b.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); open(); } });
      return b;
    }));
  }

  // ---------------------------------------------------------------- boot
  setPhase(p) {
    this.phase = p; this.root.dataset.phase = p; this.version++;
    this.bus.emit('pc:phase', { phase: p, id: this.id });
  }

  powerOn() {
    if (this.phase !== 'off') return;
    this.bootStart = performance.now();
    this.state.patchComputer(this.id, { powered: true });
    if (this.settings.get('instantBoot')) return this._afterBoot();
    this.setPhase('post');
    const lines = [
      'HorizonBIOS v4.51PG (fictif), An Energy Star Ally',
      'Copyright (C) 1984-2005, Horizon Systems',
      '',
      'Processeur : 2,80 GHz',
      'Test mémoire : 524288K OK',
      '',
      'Détection disque maître primaire ... HZ-80GB',
      'Détection lecteur esclave primaire ... CD-RW 52x',
      'Lecteur de disquettes A: 1,44 Mo 3½"',
      '',
      'Démarrage depuis le disque dur...',
    ];
    this.post.replaceChildren();
    let i = 0;
    this._postTimer = setInterval(() => {
      if (i >= lines.length) { clearInterval(this._postTimer); this._bootTimer = setTimeout(() => this._logo(), 450); return; }
      this.post.append(el('div', {}, lines[i++] || '\u00a0'));
      this.version++;
      if (i === 5) this.sound('hdd');
    }, 140);
  }

  _logo() {
    this.setPhase('logo');
    this.sound('hdd');
    this._bootTimer = setTimeout(() => this._afterBoot(), 2600);
  }

  _afterBoot() {
    clearInterval(this._postTimer); clearTimeout(this._bootTimer);
    this.state.patchComputer(this.id, { booted: true });
    if (this.loggedIn || !this.data.login?.required) this._welcome();
    else { this.setPhase('login'); setTimeout(() => this.loginPwd.focus(), 50); }
  }

  skipBoot() { if (this.phase === 'post' || this.phase === 'logo') this._afterBoot(); }

  _welcome() {
    this.loggedIn = true;
    this.state.patchComputer(this.id, { loggedIn: true });
    this.setPhase('welcome');
    this.sound('bootChime');
    setTimeout(() => {
      this.setPhase('desktop');
      this._tick();
      this.bus.emit('pc:desktop', { id: this.id });
    }, this.settings.get('instantBoot') ? 300 : 1300);
  }

  _tick() {
    clearInterval(this._clockTimer);
    const upd = () => { this.clock.textContent = this.clockString(); };
    upd(); this._clockTimer = setInterval(upd, 15000);
  }

  powerOff() {
    clearInterval(this._postTimer); clearTimeout(this._bootTimer); clearInterval(this._clockTimer);
    for (const w of [...this.windows]) w.close();
    this.startMenu.hidden = true;
    this.loginPwd.value = ''; this.loginMsg.textContent = '';
    this.setPhase('off');
    this.state.patchComputer(this.id, { powered: false, booted: false });
  }

  /** Restore after loading a save: skip straight to the right phase. */
  resume(saved) {
    if (!saved?.powered) return;
    this.bootStart = performance.now();
    this.loggedIn = !!saved.loggedIn;
    if (this.loggedIn) { this.setPhase('desktop'); this._tick(); } else { this.setPhase('login'); }
  }

  // ---------------------------------------------------------------- windows
  openApp(name, args = {}) {
    if (this.phase !== 'desktop') return null;
    const app = APPS[name];
    if (!app) return null;
    const spec = app(this, args);
    this.bus.emit('pc:app', { app: name, id: this.id });
    return this._createWindow(spec);
  }

  _createWindow(spec) {
    const titleEl = el('span', { class: 'win-title-text' }, spec.title);
    const btn = (cls, label, fn) => el('button', { class: 'win-btn ' + cls, type: 'button', 'aria-label': label, onclick: (e) => { e.stopPropagation(); fn(); } });
    const win = el('section', { class: 'os-window' + (spec.dialog ? ' dialog' : ''), role: 'dialog', 'aria-label': spec.title },
      el('header', { class: 'win-title' }, h(osIcon(spec.icon)), titleEl,
        el('div', { class: 'win-btns' },
          spec.dialog ? null : btn('min', t('os.minimize'), () => api.minimize()),
          spec.dialog ? null : btn('max', t('os.maximize'), () => api.toggleMax()),
          btn('close', t('ui.close'), () => api.close()))),
      el('div', { class: 'win-body' }, spec.el));
    const n = this.windows.length;
    const W = this.winLayer.clientWidth || 800, H = this.winLayer.clientHeight || 570;
    const w = Math.min(spec.w || 480, W - 20), hgt = Math.min(spec.h || 320, H - 20);
    Object.assign(win.style, { width: w + 'px', height: hgt + 'px', left: Math.max(4, (W - w) / 2 - 60 + n * 24) + 'px', top: Math.max(4, (H - hgt) / 2 - 40 + n * 22) + 'px' });
    const task = el('button', { class: 'os-taskbtn', type: 'button', onclick: () => (api.minimized || this.top !== api ? api.focus() : api.minimize()) }, h(osIcon(spec.icon)), el('span', {}, spec.title));
    const api = {
      el: win, spec, minimized: false, maximized: false,
      setTitle: (s) => { titleEl.textContent = s; task.lastChild.textContent = s; win.setAttribute('aria-label', s); },
      focus: () => {
        api.minimized = false; win.hidden = false;
        win.style.zIndex = ++this.z; this.top = api;
        this.windows.forEach((x) => { x.el.classList.toggle('active', x === api); x.task?.classList.toggle('active', x === api); });
        spec.focus?.(); this.version++;
      },
      minimize: () => { api.minimized = true; win.hidden = true; task.classList.remove('active'); this.version++; },
      toggleMax: () => { api.maximized = !api.maximized; win.classList.toggle('max', api.maximized); this.version++; },
      close: () => {
        win.remove(); task.remove();
        this.windows = this.windows.filter((x) => x !== api);
        spec.onClose?.(); this.version++;
        const next = this.windows[this.windows.length - 1]; if (next) next.focus();
      },
      task: spec.dialog ? null : task,
    };
    spec.setTitle = api.setTitle; spec.close = api.close;
    win.addEventListener('pointerdown', () => { if (this.top !== api) api.focus(); });
    this._makeDraggable(win, win.querySelector('.win-title'), api);
    win.querySelector('.win-title').addEventListener('dblclick', () => !spec.dialog && api.toggleMax());
    this.winLayer.append(win);
    if (!spec.dialog) this.taskButtons.append(task);
    this.windows.push(api);
    if (this.compact && !spec.dialog) api.toggleMax();
    api.focus();
    return api;
  }

  _makeDraggable(win, handle, api) {
    let start = null;
    handle.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.win-btn') || api.maximized) return;
      const scale = this._scale();
      start = { x: e.clientX, y: e.clientY, l: win.offsetLeft, t: win.offsetTop, scale };
      handle.setPointerCapture(e.pointerId);
    });
    handle.addEventListener('pointermove', (e) => {
      if (!start) return;
      const W = this.winLayer.clientWidth, H = this.winLayer.clientHeight;
      const l = start.l + (e.clientX - start.x) / start.scale, tp = start.t + (e.clientY - start.y) / start.scale;
      win.style.left = Math.max(-win.offsetWidth + 60, Math.min(W - 60, l)) + 'px';
      win.style.top = Math.max(0, Math.min(H - 24, tp)) + 'px';
    });
    const end = () => { if (start) this.version++; start = null; };
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
  }

  _scale() {
    const r = this.root.getBoundingClientRect();
    return r.width / (this.root.offsetWidth || r.width) || 1;
  }

  setCompact(v) {
    this.compact = v;
    this.root.classList.toggle('compact', v);
    if (v) for (const w of this.windows) if (!w.maximized && !w.spec.dialog) w.toggleMax();
  }

  /** Lightweight description of what is on screen, for the 3D monitor texture. */
  snapshot() {
    return {
      phase: this.phase,
      postLines: [...this.post.children].map((c) => c.textContent),
      windows: this.windows.filter((w) => !w.minimized).map((w) => ({
        title: w.el.querySelector('.win-title-text')?.textContent || '',
        x: w.el.offsetLeft, y: w.el.offsetTop, w: w.el.offsetWidth, h: w.el.offsetHeight, max: w.maximized, active: w === this.top,
      })),
      clock: this.clock.textContent,
    };
  }
}
