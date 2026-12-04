import { el } from '../ui/dom.js';
import { VirtualFS, formatSize } from './VirtualFS.js';
import { osIcon } from './icons.js';
import { t, tr } from '../i18n/index.js';
import { documentSource, renderSource, needleFor } from './htmlSource.js';

const iconFor = (n) => (n.type === 'dir' ? 'folder' : n.kind === 'image' ? 'image' : n.kind === 'binary' ? 'binary' : n.name?.endsWith('.log') ? 'log' : 'text');
const typeFor = (n) => (n.type === 'dir' ? t('os.type.folder') : n.kind === 'image' ? t('os.type.image') : n.kind === 'binary' ? t('os.type.app') : t('os.type.text'));
const h = (html) => { const d = document.createElement('span'); d.innerHTML = html; return d.firstChild; };
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ------------------------------------------------------------------ explorer
function explorer(os, { path = 'C:/' } = {}) {
  let cur = VirtualFS.join(path);
  let hidden = false;
  const history = [];
  const addr = el('input', { class: 'os-input addr', value: cur.replace(/\//g, '\\'), 'aria-label': t('os.address') });
  const list = el('div', { class: 'ex-list', role: 'listbox', tabindex: '0', 'aria-label': t('os.files') });
  const status = el('div', { class: 'os-status' });
  const hiddenBox = el('input', { type: 'checkbox' });
  hiddenBox.addEventListener('change', () => { hidden = hiddenBox.checked; render(); });
  const nav = (p, push = true) => {
    const node = os.fs.resolve(p);
    if (!node || node.type !== 'dir') { os.alert(t('os.explorer'), t('os.notFound', { path: p }), 'warn'); return; }
    if (push) history.push(cur);
    cur = VirtualFS.join(p); render();
  };
  const open = (item) => {
    os.sound('uiClick');
    if (item.type === 'dir') return nav(item.path);
    if (item.kind === 'image') return os.openApp('imageviewer', { path: item.path });
    if (item.kind === 'binary') return os.alert(item.name, t('os.cannotRun'), 'warn');
    os.openApp('notepad', { path: item.path });
  };
  function render() {
    addr.value = cur.replace(/\//g, '\\');
    win.setTitle(VirtualFS.split(cur).pop() || t('os.mycomputer'));
    const items = os.fs.list(cur, { hidden });
    list.replaceChildren(
      el('div', { class: 'ex-row ex-head' }, el('span', {}, t('os.col.name')), el('span', {}, t('os.col.size')), el('span', {}, t('os.col.type')), el('span', {}, t('os.col.modified'))),
      ...items.map((it) => {
        const row = el('div', { class: 'ex-row' + (it.hidden ? ' is-hidden' : ''), role: 'option', tabindex: '-1', 'data-path': it.path },
          el('span', { class: 'ex-name' }, h(osIcon(iconFor(it))), it.name),
          el('span', {}, it.type === 'file' ? formatSize(it.size) : ''),
          el('span', {}, typeFor(it)),
          el('span', {}, it.modified || ''));
        row.addEventListener('click', () => { list.querySelectorAll('.sel').forEach((x) => x.classList.remove('sel')); row.classList.add('sel'); if (os.compact) open(it); });
        row.addEventListener('dblclick', () => open(it));
        row.addEventListener('keydown', (e) => { if (e.key === 'Enter') open(it); });
        return row;
      }),
    );
    status.textContent = t('os.objects', { n: items.length });
    if (cur.toLowerCase().includes('journaux')) os.clue('pc:logs');
    if (hidden && items.some((i) => i.hidden)) os.clue('pc:hidden');
  }
  list.addEventListener('keydown', (e) => {
    const rows = [...list.querySelectorAll('.ex-row[role=option]')];
    const i = rows.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); (rows[i + 1] || rows[0])?.focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); (rows[i - 1] || rows[rows.length - 1])?.focus(); }
    if (e.key === 'Backspace') nav(VirtualFS.join(cur, '..'));
  });
  addr.addEventListener('keydown', (e) => { if (e.key === 'Enter') nav(addr.value.replace(/\\/g, '/')); });
  const tool = el('div', { class: 'os-toolbar' },
    el('button', { class: 'os-tbtn', type: 'button', onclick: () => history.length && nav(history.pop(), false) }, '◀ ' + t('os.back')),
    el('button', { class: 'os-tbtn', type: 'button', onclick: () => nav(VirtualFS.join(cur, '..')) }, '▲ ' + t('os.up')),
    el('label', { class: 'os-check' }, hiddenBox, t('os.showHidden')));
  const side = el('div', { class: 'ex-side' },
    el('div', { class: 'ex-side-box' }, el('b', {}, t('os.places')),
      ...[['C:/', t('os.mycomputer')], ['C:/Documents/archiviste', t('os.mydocs')], ['C:/Corbeille', t('os.trash')]].map(([p, l]) => el('a', { href: '#', onclick: (e) => { e.preventDefault(); nav(p); } }, l))));
  const body = el('div', { class: 'ex' }, tool, el('div', { class: 'os-addrbar' }, el('span', {}, t('os.address')), addr), el('div', { class: 'ex-main' }, side, list), status);
  const win = { title: t('os.explorer'), icon: path.includes('Corbeille') ? 'trash' : 'folderOpen', el: body, w: 560, h: 380 };
  queueMicrotask(render);
  win.setTitle = () => {};
  return win;
}

// ------------------------------------------------------------------ notepad
function notepad(os, { path = null, content = null, readOnly = false, title = null } = {}) {
  const node = path ? os.fs.resolve(path) : null;
  if (node) os.fileOpened(path, node);
  const ta = el('textarea', { class: 'np-text', spellcheck: 'false', 'aria-label': title || t('os.notepad') });
  ta.value = content ?? node?.content ?? '';
  ta.readOnly = readOnly;
  ta.addEventListener('keydown', () => os.sound('key'));
  const save = () => {
    let p = path;
    if (!p) p = 'C:/Documents/archiviste/' + (prompt(t('os.saveAs'), 'note.txt') || 'note.txt').replace(/[^\w.\-]/g, '_');
    os.fs.write(p, ta.value); os.persist();
    os.alert(t('os.notepad'), t('os.saved'), 'info');
  };
  const menu = el('div', { class: 'os-menubar' },
    el('button', { type: 'button', onclick: () => { ta.value = ''; } }, t('os.new')),
    readOnly ? null : el('button', { type: 'button', onclick: save }, t('os.save')),
    el('button', { type: 'button', onclick: () => ta.classList.toggle('wrap') }, t('os.wrap')));
  const name = title || (path ? VirtualFS.split(path).pop() : t('os.untitled'));
  return { title: `${name} - ${t('os.notepad')}`, icon: 'notepad', el: el('div', { class: 'np' }, menu, ta), w: 520, h: 360, focus: () => ta.focus() };
}

// ------------------------------------------------------------------ image viewer
function imageviewer(os, { path }) {
  const node = os.fs.resolve(path);
  const c = document.createElement('canvas'); c.width = 400; c.height = 300;
  const ctx = c.getContext('2d');
  if (node?.image === 'serveur') {
    ctx.fillStyle = '#1d2226'; ctx.fillRect(0, 0, 400, 300);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = '#3a3f44'; ctx.fillRect(40 + i * 120, 40, 90, 230);
      for (let k = 0; k < 9; k++) { ctx.fillStyle = '#23272b'; ctx.fillRect(48 + i * 120, 50 + k * 24, 74, 18); ctx.fillStyle = k % 3 ? '#4caf50' : '#e0a030'; ctx.fillRect(110 + i * 120, 56 + k * 24, 4, 4); }
    }
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, 300); g.addColorStop(0, '#9cb8d0'); g.addColorStop(1, '#d8d0bc');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 400, 300);
    ctx.fillStyle = '#8a7a62'; ctx.fillRect(60, 110, 280, 150);
    ctx.fillStyle = '#6a5a46'; ctx.beginPath(); ctx.moveTo(40, 115); ctx.lineTo(200, 50); ctx.lineTo(360, 115); ctx.fill();
    for (let i = 0; i < 5; i++) { ctx.fillStyle = '#d8d0bc'; ctx.fillRect(80 + i * 52, 130, 14, 120); }
    ctx.fillStyle = '#3a2e24'; ctx.fillRect(180, 190, 40, 70);
    ctx.fillStyle = '#fff'; ctx.font = '12px Tahoma, sans-serif'; ctx.fillText(node?.image === 'musee' ? 'Musée des Souvenirs — façade, 2006' : 'Inauguration — 02/02/2006', 10, 290);
  }
  return { title: `${VirtualFS.split(path).pop()} - ${t('os.viewer')}`, icon: 'image', el: el('div', { class: 'iv' }, c), w: 440, h: 360 };
}

// ------------------------------------------------------------------ browser
/** Resolve a simulated site's markup (static string, or a function of the challenge context). */
function siteHTML(os, site) {
  return typeof site.html === 'function' ? site.html(os.siteContext || {}) : site.html;
}

function browser(os, { url } = {}) {
  const sites = os.data.sites;
  const history = []; let idx = -1;
  const addr = el('input', { class: 'os-input addr', 'aria-label': t('os.address') });
  const page = el('div', { class: 'br-page', tabindex: '0' });
  const status = el('div', { class: 'os-status' }, t('os.done'));
  const dev = el('div', { class: 'br-dev', hidden: true, role: 'region', 'aria-label': t('os.dev.title') });
  const menuLayer = el('div', { class: 'br-ctx', hidden: true, role: 'menu' });
  let current = null; let source = null; let devView = null;

  const sourceOf = (u) => {
    const site = sites[u];
    if (!site) return documentSource({ title: t('os.404title'), body: '<!-- 404 -->' });
    return documentSource({ title: site.title, body: siteHTML(os, site) });
  };
  const load = (u, push = true) => {
    u = u.trim();
    if (!/^https?:\/\//i.test(u)) u = 'http://' + u;
    if (!u.endsWith('/') && !/\.\w+$/.test(u.split('/').pop())) u += '/';
    status.textContent = t('os.loading', { url: u });
    page.classList.add('loading');
    setTimeout(() => {
      page.classList.remove('loading');
      current = u; source = sourceOf(u);
      addr.value = u;
      const site = sites[u];
      if (site) {
        page.innerHTML = siteHTML(os, site); // trusted, authored mock content (data/computer2006.js)
        win.setTitle?.(`${site.title} - ${t('os.browser')}`);
      } else {
        page.innerHTML = `<div class="site site-error"><h1>${esc(t('os.404title'))}</h1><p>${esc(t('os.404text'))}</p><ul><li>${esc(t('os.404hint'))}</li></ul><p class="muted">${esc(u)}</p></div>`;
      }
      if (push) { history.splice(idx + 1); history.push(u); idx = history.length - 1; }
      status.textContent = t('os.done');
      if (!dev.hidden) showDev();
      os.bus.emit('pc:page', { url: u });
    }, 280 + Math.random() * 400);
  };
  const back = () => { if (idx > 0) load(history[--idx], false); };
  const reload = () => current && load(current, false);
  page.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-href]');
    if (a) { e.preventDefault(); os.sound('uiClick'); load(a.dataset.href); }
  });

  // --- view source (separate window, like a 2006 browser)
  const viewSource = () => {
    if (!current) return;
    os.openApp('source', { url: current, source });
    os.bus.emit('pc:source', { url: current, via: 'view-source' });
  };
  // --- docked developer tools ("Inspecter l'élément")
  const showDev = (target) => {
    if (!current) return;
    devView = renderSource(source, { label: t('os.dev.elements') });
    dev.replaceChildren(
      el('div', { class: 'br-dev-head' },
        el('span', { class: 'br-dev-tab on' }, t('os.dev.elements')),
        el('span', { class: 'br-dev-url' }, current),
        el('button', { class: 'win-btn close', type: 'button', 'aria-label': t('ui.close'), onclick: () => { dev.hidden = true; os.version++; } })),
      devView.el);
    dev.hidden = false;
    os.version++;
    if (target) requestAnimationFrame(() => devView.select(needleFor(target)));
    os.bus.emit('pc:source', { url: current, via: 'inspector' });
  };
  const toggleDev = () => { if (dev.hidden) showDev(); else { dev.hidden = true; os.version++; } };

  // --- context menu inside the virtual page only
  const closeMenu = () => { menuLayer.hidden = true; };
  let menuTarget = null;
  page.addEventListener('contextmenu', (e) => {
    e.preventDefault(); e.stopPropagation();
    menuTarget = e.target;
    const scale = os._scale();
    const r = body.getBoundingClientRect();
    const x = (e.clientX - r.left) / scale, y = (e.clientY - r.top) / scale;
    const item = (label, key, fn) => el('button', { type: 'button', role: 'menuitem', class: 'br-ctx-item', onclick: () => { closeMenu(); os.sound('uiClick'); fn(); } }, el('span', {}, label), key ? el('kbd', {}, key) : null);
    menuLayer.replaceChildren(
      item(t('os.back'), null, back),
      item(t('os.ctx.reload'), null, reload),
      el('hr'),
      item(t('os.viewSourceFull'), 'Ctrl+U', viewSource),
      item(t('os.ctx.inspect'), null, () => showDev(menuTarget)),
    );
    menuLayer.hidden = false;
    const mw = 210, mh = 140;
    menuLayer.style.left = Math.min(x, body.offsetWidth - mw - 4) + 'px';
    menuLayer.style.top = Math.min(y, body.offsetHeight - mh - 4) + 'px';
    menuLayer.querySelector('button')?.focus();
  });
  const outside = (e) => { if (!menuLayer.hidden && !menuLayer.contains(e.target)) closeMenu(); };
  document.addEventListener('pointerdown', outside, true);

  addr.addEventListener('keydown', (e) => { if (e.key === 'Enter') load(addr.value); });
  const bar = el('div', { class: 'os-toolbar' },
    el('button', { class: 'os-tbtn', type: 'button', onclick: back }, '◀ ' + t('os.back')),
    el('button', { class: 'os-tbtn', type: 'button', onclick: () => { if (idx < history.length - 1) load(history[++idx], false); } }, t('os.forward') + ' ▶'),
    el('button', { class: 'os-tbtn', type: 'button', 'aria-label': t('os.ctx.reload'), onclick: reload }, '↻'),
    el('button', { class: 'os-tbtn', type: 'button', onclick: () => load(os.data.homepage) }, '⌂ ' + t('os.home')));
  const menu = el('div', { class: 'os-menubar' },
    el('button', { type: 'button', onclick: () => load(os.data.homepage) }, t('os.file')),
    el('button', { type: 'button', title: 'Ctrl+U', onclick: viewSource }, t('os.viewMenu') + ' › ' + t('os.source')),
    el('button', { type: 'button', onclick: toggleDev }, t('os.tools') + ' › ' + t('os.dev.title')),
    el('button', { type: 'button', onclick: () => load('http://forum.web2006.net/') }, t('os.favorites')));
  const body = el('div', { class: 'br' }, menu, bar, el('div', { class: 'os-addrbar' }, el('span', {}, t('os.address')), addr, el('button', { class: 'os-tbtn go', type: 'button', onclick: () => load(addr.value) }, t('os.go'))), page, dev, status, menuLayer);
  body.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyU') { e.preventDefault(); e.stopPropagation(); viewSource(); }
    else if (e.key === 'F12') { e.preventDefault(); e.stopPropagation(); toggleDev(); }
    else if (e.key === 'Escape' && !menuLayer.hidden) { e.preventDefault(); e.stopPropagation(); closeMenu(); page.focus(); }
  });
  const win = { title: t('os.browser'), icon: 'browser', el: body, w: 640, h: 470, onClose: () => document.removeEventListener('pointerdown', outside, true) };
  queueMicrotask(() => load(url || os.data.homepage));
  return win;
}

// ------------------------------------------------------------------ view-source window
function source(os, { url, source: src }) {
  const view = renderSource(src || '', { label: t('os.source') });
  const copy = async () => {
    try { await navigator.clipboard.writeText(src); fb.textContent = t('os.copied'); } catch { fb.textContent = t('os.copyFail'); }
    setTimeout(() => { fb.textContent = ''; }, 1800);
  };
  const fb = el('span', { class: 'src-fb', role: 'status', 'aria-live': 'polite' });
  const bar = el('div', { class: 'os-menubar' },
    el('button', { type: 'button', onclick: copy }, t('os.copyAll')),
    el('button', { type: 'button', onclick: () => view.el.classList.toggle('wrap') }, t('os.wrap')),
    fb);
  const body = el('div', { class: 'src-win' }, bar, view.el);
  body.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyA' && document.activeElement === view.el) {
      e.preventDefault(); const r = document.createRange(); r.selectNodeContents(view.el); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
    }
  });
  return { title: `${t('os.sourceOf')} ${url}`, icon: 'notepad', el: body, w: 600, h: 420, focus: () => view.el.focus() };
}

// ------------------------------------------------------------------ terminal
function terminal(os) {
  const unix = os.data.shell === 'unix';
  let cwd = unix ? 'C:/Documents' : 'C:/Documents/archiviste';
  const out = el('div', { class: 'term-out', role: 'log', 'aria-live': 'polite' });
  const input = el('input', { class: 'term-in', 'aria-label': t('os.terminal'), autocomplete: 'off', spellcheck: 'false' });
  const promptEl = el('span', { class: 'term-prompt' });
  const hist = []; let hi = 0;
  const print = (s, cls) => { out.append(el('div', { class: cls || '' }, s)); out.scrollTop = out.scrollHeight; };
  const winPath = () => (unix ? '~/' + cwd.replace(/^C:\/?/, '').replace(/\/$/, '') : cwd.replace(/\//g, '\\').replace(/\\$/, '') || 'C:');
  const promptStr = () => (unix ? `${os.data.user}@horizon26:${winPath()}$ ` : winPath() + '>');
  const updPrompt = () => { promptEl.textContent = promptStr(); };
  const cmds = {
    help: () => print(t('os.term.help')),
    aide: () => cmds.help(),
    ver: () => print(`${os.data.osName} [version 5.1.2600]`),
    whoami: () => print(`horizon\\${os.data.user}`),
    date: () => print(os.clockString(true)),
    cls: () => out.replaceChildren(), clear: () => out.replaceChildren(),
    echo: (a) => print(a.join(' ')),
    dir: (a) => {
      const p = a[0] ? VirtualFS.join(cwd, a[0].replace(/\\/g, '/')) : cwd;
      const items = os.fs.list(p, { hidden: a.includes('/a') || a.includes('-a') });
      print(` ${t('os.term.dirOf')} ${p.replace(/\//g, '\\')}\n`);
      for (const it of items) print(`${(it.modified || '2006-01-01 00:00').padEnd(17)}  ${it.type === 'dir' ? '<REP>     ' : String(it.size).padStart(9) + ' '} ${it.name}`);
      print(`        ${t('os.objects', { n: items.length })}`);
    },
    ls: (a) => cmds.dir(a),
    cd: (a) => {
      if (!a[0]) return print(winPath());
      const p = VirtualFS.join(cwd, a[0].replace(/\\/g, '/'));
      const n = os.fs.resolve(p);
      if (n?.type === 'dir') { cwd = p; updPrompt(); } else print(t('os.term.noPath'));
    },
    type: (a) => {
      if (!a[0]) return print(t('os.term.syntax'));
      const n = os.fs.resolve(VirtualFS.join(cwd, a[0].replace(/\\/g, '/')));
      if (n?.type === 'file') { print(n.kind === 'text' ? n.content : t('os.term.binary')); os.fileOpened(VirtualFS.join(cwd, a[0].replace(/\\/g, '/')), n); }
      else print(t('os.term.noFile'));
    },
    cat: (a) => cmds.type(a),
    tree: () => {
      const walk = (p, pre) => { for (const it of os.fs.list(p)) { print(pre + (it.type === 'dir' ? '+-- ' : '|   ') + it.name); if (it.type === 'dir') walk(it.path, pre + '|   '); } };
      print(winPath()); walk(cwd, '');
    },
    ipconfig: () => print('Configuration IP de Horizon\n\n  Carte Ethernet Connexion au réseau local :\n     Adresse IP. . . . . . : 192.168.0.12\n     Masque  . . . . . . . : 255.255.255.0\n     Passerelle. . . . . . : 192.168.0.1'),
    ping: (a) => { const host = a[0] || 'localhost'; print(`Envoi d'une requête 'ping' sur ${host} :`); for (let i = 0; i < 3; i++) setTimeout(() => print(`Réponse de ${host} : octets=32 temps=${20 + Math.round(Math.random() * 30)} ms TTL=64`), 300 * (i + 1)); },
    exit: () => win.close?.(),
    ...os.terminalCommands, // extension point for future challenges
  };
  input.addEventListener('keydown', (e) => {
    os.sound('key');
    if (e.key === 'ArrowUp') { e.preventDefault(); if (hist.length) input.value = hist[hi = Math.max(0, hi - 1)]; return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); input.value = hist[hi = Math.min(hist.length, hi + 1)] || ''; return; }
    if (e.key !== 'Enter') return;
    const line = input.value.slice(0, 200); input.value = '';
    print(`${promptStr()}${line}`, 'term-echo');
    if (!line.trim()) return;
    hist.push(line); hi = hist.length;
    const [c, ...args] = line.trim().split(/\s+/);
    const fn = cmds[c.toLowerCase()];
    if (fn) fn(args, { print, cwd }); else print(unix ? `${c}: ${t('os.term.notFound26')}` : t('os.term.unknown', { cmd: c }));
  });
  print(unix ? `${os.data.osName} — terminal (simulation : aucune commande n’est exécutée sur votre machine)\n${t('os.term.hint26')}\n` : `${os.data.osName} [version 5.1.2600]\n(C) Horizon Systems 1985-2006 (fictif).\n`);
  updPrompt();
  const body = el('div', { class: 'term', onclick: () => input.focus() }, out, el('div', { class: 'term-line' }, promptEl, input));
  const win = { title: unix ? 'Terminal' : t('os.terminal'), icon: 'terminal', el: body, w: 560, h: 340, focus: () => input.focus() };
  return win;
}

// ------------------------------------------------------------------ restoration console (answer submission)
function restore(os) {
  const list = os.challenges.list({ room: 'room-2006' });
  let sel = list[0];
  const detail = el('div', { class: 'rs-detail' });
  const side = el('div', { class: 'rs-side', role: 'tablist' });
  const renderSide = () => side.replaceChildren(...list.map((c) => el('button', {
    class: 'rs-tab' + (c === sel ? ' on' : '') + (os.challenges.isSolved(c.id) ? ' solved' : ''), type: 'button', role: 'tab', 'aria-selected': String(c === sel),
    onclick: () => { sel = c; renderSide(); renderDetail(); },
  }, os.challenges.isSolved(c.id) ? '✔ ' : '◌ ', tr(c.title))));
  const renderDetail = () => {
    if (!sel) { detail.replaceChildren(el('p', {}, t('os.rs.none'))); return; }
    const solved = os.challenges.isSolved(sel.id);
    const input = el('input', { class: 'os-input rs-input', maxlength: '64', 'aria-label': t('os.rs.answer'), autocomplete: 'off', spellcheck: 'false', placeholder: tr(sel.answerFormat) || '' });
    const fb = el('div', { class: 'rs-feedback', role: 'status', 'aria-live': 'polite' });
    let hintN = 0;
    const hints = el('ul', { class: 'rs-hints' });
    const submit = async () => {
      if (!input.value.trim()) return;
      fb.className = 'rs-feedback busy'; fb.textContent = t('os.rs.checking');
      btn.disabled = true;
      const res = await os.challenges.submit(sel.id, input.value);
      btn.disabled = false;
      if (!res.ok) { fb.className = 'rs-feedback err'; fb.textContent = t('os.rs.error'); os.sound('osError'); return; }
      if (res.correct) { fb.className = 'rs-feedback ok'; fb.textContent = t('os.rs.ok'); os.sound('success'); renderSide(); setTimeout(renderDetail, 1400); }
      else { fb.className = 'rs-feedback err'; fb.textContent = t('os.rs.wrong'); os.sound('osError'); input.select(); }
    };
    input.addEventListener('keydown', (e) => { os.sound('key'); if (e.key === 'Enter') submit(); });
    const btn = el('button', { class: 'os-btn primary', type: 'button', onclick: submit }, t('os.rs.submit'));
    detail.replaceChildren(...[
      el('h3', {}, tr(sel.title)),
      sel.placeholder ? el('div', { class: 'rs-badge' }, t('os.rs.placeholder')) : null,
      el('p', {}, tr(sel.brief)),
      solved ? el('div', { class: 'rs-feedback ok' }, t('os.rs.restored')) : el('div', { class: 'rs-form' },
        el('label', {}, t('os.rs.answer'), input), btn, fb,
        sel.hints?.length ? el('button', { class: 'os-btn', type: 'button', onclick: () => { if (hintN < sel.hints.length) hints.append(el('li', {}, tr(sel.hints[hintN++]))); } }, t('os.rs.hint')) : null,
        hints),
    ].filter(Boolean));
  };
  renderSide(); renderDetail();
  const body = el('div', { class: 'rs' },
    el('div', { class: 'rs-banner' }, h(osIcon('restore')), el('div', {}, el('b', {}, 'Mnémo — Restauration'), el('small', {}, t('os.rs.sub')))),
    el('div', { class: 'rs-main' }, side, detail));
  return { title: t('os.restore'), icon: 'restore', el: body, w: 560, h: 400, focus: () => detail.querySelector('input')?.focus() };
}

export const APPS = { explorer, notepad, imageviewer, browser, source, terminal, restore };
