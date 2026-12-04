import { el } from '../ui/dom.js';

/**
 * Simulated "view source" support for the virtual browser.
 * Everything is rendered with textContent — the source is never re-parsed as
 * HTML, so nothing a page contains can execute.
 */

/** Full document source of a simulated page, as a 2006 server would send it. */
export function documentSource({ title = '', body = '' }) {
  const inner = body.replace(/^\n+|\s+$/g, '').split('\n').map((l) => (l ? '  ' + l : l)).join('\n');
  return [
    '<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 4.01 Transitional//EN">',
    '<html>',
    '<head>',
    '  <meta http-equiv="Content-Type" content="text/html; charset=iso-8859-1">',
    `  <title>${title}</title>`,
    '  <link rel="stylesheet" type="text/css" href="style.css">',
    '</head>',
    '<body>',
    inner,
    '</body>',
    '</html>',
  ].join('\n');
}

/**
 * Tokenise HTML for highlighting.
 * Token classes: d doctype · c comment · t tag punctuation/name · a attribute name · v attribute value · x text
 * @returns {Array<Array<[string, string]>>} lines of [class, text]
 */
export function tokenizeHTML(src) {
  const toks = [];
  let i = 0;
  const push = (c, s) => { if (s) toks.push([c, s]); };
  while (i < src.length) {
    if (src.startsWith('<!--', i)) {
      const end = src.indexOf('-->', i + 4);
      const j = end < 0 ? src.length : end + 3;
      push('c', src.slice(i, j)); i = j; continue;
    }
    if (src.startsWith('<!', i)) {
      const j = src.indexOf('>', i); const k = j < 0 ? src.length : j + 1;
      push('d', src.slice(i, k)); i = k; continue;
    }
    if (src[i] === '<' && /[a-zA-Z/]/.test(src[i + 1] || '')) {
      const m = /^<\/?[a-zA-Z0-9-]+/.exec(src.slice(i));
      push('t', m[0]); i += m[0].length;
      while (i < src.length && src[i] !== '>') {
        const rest = src.slice(i);
        let mm;
        if ((mm = /^\s+/.exec(rest))) { push('x', mm[0]); i += mm[0].length; continue; }
        if ((mm = /^\/(?=>)/.exec(rest))) { push('t', mm[0]); i += 1; continue; }
        if ((mm = /^[^\s=>/]+/.exec(rest))) { push('a', mm[0]); i += mm[0].length; continue; }
        if (rest[0] === '=') { push('x', '='); i += 1; continue; }
        if ((mm = /^("[^"]*"|'[^']*'|[^\s>]+)/.exec(rest))) { push('v', mm[0]); i += mm[0].length; continue; }
        push('x', rest[0]); i += 1;
      }
      if (src[i] === '>') { push('t', '>'); i += 1; }
      continue;
    }
    const j = src.indexOf('<', i + 1);
    const k = j < 0 ? src.length : j;
    push('x', src.slice(i, k)); i = k;
  }
  // split tokens across lines
  const lines = [[]];
  for (const [c, s] of toks) {
    const parts = s.split('\n');
    parts.forEach((p, n) => { if (n) lines.push([]); if (p) lines[lines.length - 1].push([c, p]); });
  }
  return lines;
}

/** Source view with line numbers + highlighting. Returns { el, lines, select(n) }. */
export function renderSource(src, { label = 'Source' } = {}) {
  const lines = tokenizeHTML(src);
  const rows = lines.map((toks, n) => el('div', { class: 'src-row', 'data-line': n + 1 },
    el('span', { class: 'src-ln', 'aria-hidden': 'true' }, String(n + 1)),
    el('code', { class: 'src-code' }, ...toks.map(([c, s]) => el('span', { class: 'tk-' + c }, s)))));
  const view = el('div', { class: 'src-view', role: 'region', 'aria-label': label, tabindex: '0' }, ...rows);
  const plain = src.split('\n');
  return {
    el: view,
    text: src,
    /** Select (highlight + scroll to) the first line containing `needle`. */
    select(needle) {
      rows.forEach((r) => r.classList.remove('sel'));
      if (!needle) return;
      const idx = plain.findIndex((l) => l.includes(needle));
      if (idx < 0) return;
      const r = rows[idx]; r.classList.add('sel');
      view.scrollTop = Math.max(0, r.offsetTop - view.clientHeight / 3);
    },
  };
}

/** Best-effort search string to locate a rendered element in the source. */
export function needleFor(node) {
  if (!node || node.nodeType !== 1) return null;
  const cls = node.getAttribute('class');
  const tag = node.tagName.toLowerCase();
  const text = [...node.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' ').trim().slice(0, 24);
  if (text) return text;
  if (cls) return `<${tag} class="${cls}"`;
  return `<${tag}`;
}
