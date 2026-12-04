import { el, icon, trapFocus } from './dom.js';
import { t, tr } from '../i18n/index.js';
import { DOCUMENTS } from '../data/documents.js';
import { textureLibrary, mulberry32 } from '../assets/textures.js';

let paperURL = null;
/** Aged paper background generated from the procedural paper texture + stains. */
function paperBackground() {
  if (paperURL) return paperURL;
  const c = document.createElement('canvas'); c.width = 600; c.height = 820;
  const ctx = c.getContext('2d');
  const p = textureLibrary.raw('paper');
  if (p) ctx.drawImage(p.canvas, 0, 0, 600, 820); else { ctx.fillStyle = '#cdbf9e'; ctx.fillRect(0, 0, 600, 820); }
  const rng = mulberry32(19);
  // coffee rings & foxing
  for (let i = 0; i < 3; i++) {
    const x = 80 + rng() * 440, y = 80 + rng() * 660, r = 30 + rng() * 40;
    ctx.strokeStyle = `rgba(110,72,30,${0.12 + rng() * 0.1})`; ctx.lineWidth = 3 + rng() * 4;
    ctx.beginPath(); ctx.arc(x, y, r, rng() * 3, rng() * 3 + 5); ctx.stroke();
  }
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(120,80,40,${rng() * 0.08})`;
    ctx.beginPath(); ctx.arc(rng() * 600, rng() * 820, 2 + rng() * 14, 0, 7); ctx.fill();
  }
  // folds
  ctx.strokeStyle = 'rgba(60,45,25,0.18)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 410 + rng() * 20); ctx.lineTo(600, 400 + rng() * 20); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(300 + rng() * 20, 0); ctx.lineTo(290 + rng() * 20, 820); ctx.stroke();
  // darker edges
  const g = ctx.createRadialGradient(300, 410, 250, 300, 410, 560);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(70,45,20,0.45)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 600, 820);
  paperURL = c.toDataURL('image/jpeg', 0.85);
  return paperURL;
}

/** Document reading overlay (aged paper, zoom, keyboard/touch friendly). */
export class Inspector {
  constructor(root, bus) {
    this.bus = bus;
    this.zoom = 1;
    this.title = el('h2', { class: 'sr-only', id: 'insp-title' });
    this.paper = el('article', { class: 'paper', tabindex: '0' });
    this.stage = el('div', { class: 'paper-stage' }, this.paper);
    this.zoomLabel = el('span', { class: 'zoom-label' }, '100%');
    const tools = el('div', { class: 'inspect-tools' },
      el('button', { class: 'icon-btn', type: 'button', 'aria-label': t('inspect.zoomOut'), onclick: () => this.setZoom(this.zoom - 0.2) }, icon('zoomOut')),
      this.zoomLabel,
      el('button', { class: 'icon-btn', type: 'button', 'aria-label': t('inspect.zoomIn'), onclick: () => this.setZoom(this.zoom + 0.2) }, icon('zoomIn')),
      el('button', { class: 'menu-btn small', type: 'button', onclick: () => this.close() }, icon('close'), el('span', {}, t('inspect.close'))));
    this.el = el('div', { class: 'inspector', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'insp-title', hidden: true }, this.title, this.stage, tools);
    this.el.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' || e.code === 'KeyE') { e.preventDefault(); e.stopPropagation(); this.close(); }
      if (e.key === '+' || e.key === '=') this.setZoom(this.zoom + 0.2);
      if (e.key === '-') this.setZoom(this.zoom - 0.2);
    });
    this.stage.addEventListener('wheel', (e) => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); this.setZoom(this.zoom - Math.sign(e.deltaY) * 0.1); } }, { passive: false });
    // pinch zoom
    let pinch = null;
    this.stage.addEventListener('touchstart', (e) => { if (e.touches.length === 2) pinch = { d: dist(e.touches), z: this.zoom }; }, { passive: true });
    this.stage.addEventListener('touchmove', (e) => { if (pinch && e.touches.length === 2) this.setZoom(pinch.z * dist(e.touches) / pinch.d); }, { passive: true });
    this.stage.addEventListener('touchend', () => { pinch = null; });
    root.append(this.el);
  }

  setZoom(z) {
    this.zoom = Math.max(0.6, Math.min(2.6, z));
    this.paper.style.setProperty('--zoom', this.zoom);
    this.zoomLabel.textContent = `${Math.round(this.zoom * 100)}%`;
  }

  open(docId) {
    const doc = DOCUMENTS[docId];
    if (!doc) return;
    this.docId = docId;
    this.title.textContent = tr(doc.title);
    this.paper.className = `paper paper-${doc.style}`;
    this.paper.style.backgroundImage = `url(${paperBackground()})`;
    const paras = tr(doc.paragraphs);
    this.paper.replaceChildren(...[
      doc.placeholder ? el('div', { class: 'stamp', title: t('inspect.placeholderHelp') }, t('inspect.placeholder')) : null,
      el('h3', {}, tr(doc.title)),
      ...(Array.isArray(paras) ? paras : [paras]).map((p) => el('p', {}, p)),
      doc.signature ? el('p', { class: 'signature' }, tr(doc.signature)) : null,
    ].filter(Boolean));
    this.setZoom(window.innerWidth < 600 ? 1 : 1.1);
    this._prev = document.activeElement;
    this.el.hidden = false;
    requestAnimationFrame(() => this.el.classList.add('in'));
    this._release = trapFocus(this.el);
    setTimeout(() => this.paper.focus(), 50);
  }

  close() {
    if (this.el.hidden) return;
    this.el.classList.remove('in');
    this._release?.();
    setTimeout(() => { this.el.hidden = true; }, 250);
    this.bus.emit('inspect:closed', { id: this.docId });
  }

  get isOpen() { return !this.el.hidden; }
}

function dist(t) { return Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY); }

/** Journal of discovered clues — re-read any document already found. */
export function renderJournal(panel, state, onOpen) {
  const ids = state.get('clues');
  const docs = Object.entries(DOCUMENTS).filter(([, d]) => d.clue && ids.includes(d.clue));
  const extra = ids.filter((c) => c.startsWith('pc:'));
  panel.titleEl.textContent = t('journal.title');
  panel.body.replaceChildren(
    docs.length || extra.length ? el('ul', { class: 'journal-list' },
      ...docs.map(([id, d]) => el('li', {}, el('button', { class: 'journal-item', type: 'button', onclick: () => onOpen(id) }, icon('doc'), el('span', {}, tr(d.title)), d.placeholder ? el('em', {}, t('inspect.placeholder')) : null))),
      ...extra.map((c) => el('li', {}, el('div', { class: 'journal-item static' }, icon('computer'), el('span', {}, t('journal.' + c) || c))))) : el('p', { class: 'muted' }, t('journal.empty')),
  );
}
