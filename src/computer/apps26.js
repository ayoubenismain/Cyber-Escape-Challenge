import { el } from '../ui/dom.js';
import { t, tr, getLanguage } from '../i18n/index.js';
import { rot13, b64decode, b64encode } from '../data/computer2026.js';
import { normalizeMessage } from '../ai/AIProvider.js';

/**
 * Horizon 26 applications. All of them are simulations inside the game:
 * no real network, no code execution, no access to the real OS.
 */

// ------------------------------------------------------------------ Mnémo AI — 2026
function mnemoai(os) {
  const ai = os.ai; // { provider, context(), onCommand(text) → reply|null }
  const log = el('div', { class: 'ai-log', role: 'log', 'aria-live': 'polite', 'aria-label': t('ai.history') });
  const input = el('textarea', { class: 'ai-input', rows: 1, maxlength: 500, placeholder: t('ai.placeholder'), 'aria-label': t('ai.placeholder') });
  const send = el('button', { class: 'ai-send', type: 'button', 'aria-label': t('ai.send') }, '➤');
  const reset = el('button', { class: 'ai-reset', type: 'button' }, t('ai.reset'));
  const status = el('span', { class: 'ai-status' });
  const offline = el('div', { class: 'ai-offline' }, el('div', { class: 'ai-offline-ico' }, '⌁'), el('b', {}, t('ai.offlineTitle')), el('p', {}, t('ai.offlineText')));
  const history = os.state.computer(os.id).aiHistory || [];
  let busy = false;

  const bubble = (role, text, extra = '') => {
    const b = el('div', { class: `ai-msg ${role} ${extra}` }, el('span', { class: 'ai-who' }, role === 'user' ? t('ai.you') : 'Mnémo AI'), el('p', {}, text));
    log.append(b); log.scrollTop = log.scrollHeight; os.version++;
    return b;
  };
  const save = () => os.state.patchComputer(os.id, { aiHistory: history.slice(-30) });
  const render = () => {
    const online = os.isOnline();
    offline.hidden = online;
    input.disabled = !online; send.disabled = !online || busy;
    status.textContent = online ? t('ai.online') : t('ai.offline');
    status.classList.toggle('on', online);
  };
  const greet = () => { if (!history.length) bubble('assistant', t('ai.greeting')); };

  const submit = async () => {
    const text = input.value.trim().slice(0, 500);
    if (!text || busy || !os.isOnline()) return;
    input.value = ''; input.style.height = '';
    bubble('user', text); history.push({ role: 'user', text });
    os.sound('uiClick');
    busy = true; render();
    const typing = bubble('assistant', '…', 'typing');
    typing.querySelector('p').replaceChildren(el('span', { class: 'dot' }), el('span', { class: 'dot' }), el('span', { class: 'dot' }));
    // 1) deterministic game logic first (critical replies never depend on an LLM)
    let reply = ai.onCommand(text);
    // 2) otherwise ask the provider (local guide / backend LLM), with fallback
    if (!reply) {
      try { reply = await ai.provider.reply({ message: text, history, ctx: ai.context() }); }
      catch { reply = t('ai.error'); }
    } else {
      await new Promise((r) => setTimeout(r, 650));
    }
    typing.remove();
    bubble('assistant', reply); history.push({ role: 'assistant', text: reply });
    save();
    busy = false; render(); input.focus();
  };
  send.addEventListener('click', submit);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); return; }
    os.sound('key');
  });
  input.addEventListener('input', () => { input.style.height = ''; input.style.height = Math.min(90, input.scrollHeight) + 'px'; });
  reset.addEventListener('click', () => { history.length = 0; save(); log.replaceChildren(); greet(); });
  for (const h of history) bubble(h.role, h.text);
  greet();
  const offNet = os.bus.on('pc26:network', render);
  render();
  const body = el('div', { class: 'ai-app' },
    el('header', { class: 'ai-head' }, el('span', { class: 'ai-logo' }), el('div', {}, el('b', {}, 'Mnémo AI'), el('small', {}, ' — 2026')), status, reset),
    el('div', { class: 'ai-body' }, log, offline),
    el('div', { class: 'ai-compose' }, input, send),
    el('p', { class: 'ai-disclaimer' }, t('ai.disclaimer')));
  return { title: 'Mnémo AI — 2026', icon: 'ai', el: body, w: 560, h: 440, focus: () => input.focus(), onClose: () => offNet() };
}

// ------------------------------------------------------------------ Archive Decoder
function decoder(os) {
  const inp = el('textarea', { class: 'dec-in', rows: 3, spellcheck: 'false', 'aria-label': t('dec.input'), placeholder: t('dec.inputPh') });
  const out = el('output', { class: 'dec-out', 'aria-live': 'polite' });
  const msg = el('div', { class: 'dec-msg', role: 'status' });
  const steps = el('ol', { class: 'dec-steps' });
  let current = '';
  const show = (v, label) => {
    current = v; out.textContent = v || '—';
    if (label) steps.append(el('li', {}, label));
    os.version++;
  };
  const op = (name, fn) => {
    const src = (current || inp.value).trim();
    if (!src) { msg.textContent = t('dec.empty'); return; }
    try { const r = fn(src); msg.textContent = ''; show(r, name); os.sound('uiClick'); os.bus.emit('pc26:decode', { op: name, result: r }); }
    catch { msg.textContent = t('dec.invalidB64'); os.sound('osError'); }
  };
  const btn = (label, fn, cls = '') => el('button', { class: 'dec-btn ' + cls, type: 'button', onclick: fn }, label);
  const tools = el('div', { class: 'dec-tools' },
    btn(t('dec.b64decode'), () => op('Base64 → texte', b64decode), 'primary'),
    btn(t('dec.rot13'), () => op('ROT13', rot13), 'primary'),
    btn(t('dec.b64encode'), () => op('texte → Base64', b64encode)),
    btn(t('dec.useOutput'), () => { if (current) { inp.value = current; msg.textContent = t('dec.moved'); } }),
    btn(t('dec.copy'), async () => { try { await navigator.clipboard.writeText(current); msg.textContent = t('os.copied'); } catch { msg.textContent = t('os.copyFail'); } }),
    btn(t('dec.paste'), async () => { try { inp.value = (await navigator.clipboard.readText()).slice(0, 500); msg.textContent = ''; } catch { msg.textContent = t('dec.pasteFail'); } }),
    btn(t('dec.reset'), () => { inp.value = ''; current = ''; out.textContent = '—'; steps.replaceChildren(); msg.textContent = ''; os.version++; }));
  inp.addEventListener('input', () => { current = ''; steps.replaceChildren(); out.textContent = '—'; });
  out.textContent = '—';
  const body = el('div', { class: 'dec-app' },
    el('label', { class: 'dec-label' }, t('dec.input')), inp, tools,
    el('label', { class: 'dec-label' }, t('dec.output')), out,
    el('div', { class: 'dec-chain' }, el('span', {}, t('dec.chain')), steps), msg,
    el('p', { class: 'dec-note' }, t('dec.note')));
  return { title: 'Archive Decoder', icon: 'decoder', el: body, w: 520, h: 430, focus: () => inp.focus() };
}

// ------------------------------------------------------------------ Network status (simulation)
function netstatus(os) {
  const box = el('div', { class: 'net-app' });
  const render = () => {
    const on = os.isOnline();
    box.replaceChildren(
      el('div', { class: 'net-card ' + (on ? 'on' : 'off') },
        el('div', { class: 'net-ico' }, on ? '◉' : '○'),
        el('div', {}, el('b', {}, on ? t('net.connected') : t('net.disconnected')), el('p', {}, on ? t('net.connectedText') : t('net.disconnectedText')))),
      el('dl', { class: 'net-dl' },
        el('dt', {}, t('net.adapter')), el('dd', {}, 'eth0 — 1 Gbit/s'),
        el('dt', {}, t('net.cable')), el('dd', {}, on ? t('net.plugged') : t('net.unplugged')),
        el('dt', {}, t('net.address')), el('dd', {}, on ? '10.26.0.42 / 24' : '—'),
        el('dt', {}, t('net.gateway')), el('dd', {}, on ? 'archives-gw (10.26.0.1)' : '—'),
        el('dt', {}, 'Mnémo AI'), el('dd', {}, on ? t('ai.online') : t('ai.offline'))),
      el('p', { class: 'net-note' }, t('net.sim')));
    os.version++;
  };
  const off = os.bus.on('pc26:network', render);
  render();
  return { title: t('net.title'), icon: 'network', el: box, w: 440, h: 360, onClose: () => off() };
}

// ------------------------------------------------------------------ Archive viewer (2006 → 2026)
const ARCHIVE_ENTRIES = [
  { y: '2007', fr: 'Premier iPhone : le smartphone tactile se généralise.', en: 'First iPhone: touchscreen smartphones spread.' },
  { y: '2012', fr: 'AlexNet : l’apprentissage profond progresse grâce aux GPU.', en: 'AlexNet: deep learning advances thanks to GPUs.' },
  { y: '2012', fr: 'CRISPR-Cas9 décrit comme outil d’édition génétique (Nobel de chimie 2020).', en: 'CRISPR-Cas9 described as a gene-editing tool (Nobel Prize in Chemistry 2020).' },
  { y: '2015', fr: 'Accord de Paris sur le climat.', en: 'Paris Agreement on climate.' },
  { y: '2017', fr: 'Architecture Transformer (« Attention Is All You Need »).', en: 'Transformer architecture (“Attention Is All You Need”).' },
  { y: '2019', fr: 'Première image d’un trou noir (Event Horizon Telescope).', en: 'First image of a black hole (Event Horizon Telescope).' },
  { y: '2020', fr: 'Premiers vaccins à ARN messager autorisés (Nobel de médecine 2023).', en: 'First mRNA vaccines authorised (Nobel Prize in Medicine 2023).' },
  { y: '2021', fr: 'Perseverance se pose sur Mars ; Ingenuity vole sur une autre planète.', en: 'Perseverance lands on Mars; Ingenuity flies on another planet.' },
  { y: '2021', fr: 'Lancement du télescope spatial James Webb (images publiées en 2022).', en: 'James Webb Space Telescope launched (images released in 2022).' },
  { y: '2022 – 2023', fr: 'ChatGPT, Claude, Gemini : l’IA générative grand public.', en: 'ChatGPT, Claude, Gemini: mainstream generative AI.' },
  { y: '2024', fr: 'Prix Nobel de chimie pour la prédiction de structures de protéines (AlphaFold).', en: 'Nobel Prize in Chemistry for protein structure prediction (AlphaFold).' },
];
function archives() {
  const lang = getLanguage();
  const list = el('ol', { class: 'arc-list' }, ...ARCHIVE_ENTRIES.map((e) => el('li', {}, el('b', {}, e.y), el('span', {}, lang === 'en' ? e.en : e.fr))));
  const body = el('div', { class: 'arc-app' }, el('p', { class: 'arc-intro' }, t('arc.intro')), list, el('p', { class: 'arc-note' }, t('arc.note')));
  return { title: t('arc.title'), icon: 'archive', el: body, w: 520, h: 420 };
}

export const APPS_26 = { mnemoai, decoder, netstatus, archives };

/** Unix-flavoured terminal commands for Horizon 26 (simulation — nothing is executed). */
export function terminal26Commands(os) {
  return {
    ver: (a, { print }) => print('Horizon 26 — noyau 6.8 (fictif)'),
    whoami: (a, { print }) => print(os.data.user),
    pwd: (a, { print, cwd }) => print(cwd),
    ipconfig: (a, { print }) => cmdIp(os, print),
    ifconfig: (a, { print }) => cmdIp(os, print),
    ip: (a, { print }) => cmdIp(os, print),
    ping: (a, { print }) => {
      const host = a[0] || 'archives-gw';
      if (!os.isOnline()) { print(`ping: ${host}: ${t('net.unreachable')}`); return; }
      print(`PING ${host} (10.26.0.1) 56 octets`);
      for (let i = 0; i < 3; i++) setTimeout(() => print(`64 octets de 10.26.0.1 : icmp_seq=${i + 1} ttl=64 temps=${(0.4 + Math.random()).toFixed(2)} ms`), 250 * (i + 1));
    },
    python: (a, ctx) => cmdPython(os, a, ctx),
    python3: (a, ctx) => cmdPython(os, a, ctx),
    base64: (a, { print }) => {
      const dec = a.includes('-d') || a.includes('--decode');
      const txt = a.filter((x) => !x.startsWith('-')).join(' ');
      if (!txt) return print('usage: base64 [-d] <texte>');
      try { print(dec ? b64decode(txt) : b64encode(txt)); } catch { print('base64: ' + t('dec.invalidB64')); }
    },
    rot13: (a, { print }) => print(a.length ? rot13(a.join(' ')) : 'usage: rot13 <texte>'),
    help: (a, { print }) => print(t('os.term.help26')),
  };
}

function cmdIp(os, print) {
  if (!os.isOnline()) { print('eth0: <NO-CARRIER> état DOWN\n    (câble débranché)'); return; }
  print('eth0: <UP,LOWER_UP> mtu 1500 état UP\n    inet 10.26.0.42/24  passerelle 10.26.0.1 (archives-gw)');
}

/** `python map_protocol.py "texte"` — simulated: shows what the program would print. */
function cmdPython(os, a, { print }) {
  const file = a[0];
  if (!file) return print('Python 3.12 (simulation)\nCet environnement ne lance pas d’interpréteur interactif.');
  if (!/map_protocol\.py$/i.test(file)) return print(`python: impossible d’ouvrir '${file}' (simulation : seul map_protocol.py est disponible)`);
  const arg = a.slice(1).join(' ').replace(/^["']|["']$/g, '');
  if (!arg) return print('Traceback (most recent call last):\n  File "map_protocol.py", line 19\nIndexError: list index out of range\n\n(astuce : python map_protocol.py "texte")');
  // Mirrors encode_command(): rot_13 then base64. Never decodes for the player.
  print(b64encode(rot13(arg)));
  os.bus.emit('pc26:python', { arg });
}

export function isRecoveredCommand(text, expected) {
  return normalizeMessage(text) === normalizeMessage(expected);
}

export { tr };
