/** Tiny DOM helpers + inline icon set (original line icons, stroke = currentColor). */
export function el(tag, attrs = {}, ...children) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k === 'html') n.innerHTML = v; // only used with trusted, authored strings
    else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(n.style, v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) if (c != null && c !== false) n.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return n;
}

const P = (d) => `<path d="${d}"/>`;
const svg = (inner, vb = 24) => `<svg class="ico" viewBox="0 0 ${vb} ${vb}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;

export const ICONS = {
  hourglass: svg(P('M6 3h12M6 21h12M7 3c0 5 4 6 4 9s-4 4-4 9M17 3c0 5-4 6-4 9s4 4 4 9') + P('M9.5 18.5c1-1.4 4-1.4 5 0')),
  gear: svg('<circle cx="12" cy="12" r="3"/>' + P('M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1')),
  play: svg(P('M7 4l12 8-12 8z')),
  resume: svg(P('M5 12h14M13 6l6 6-6 6')),
  pause: svg(P('M9 5v14M15 5v14')),
  lock: svg('<rect x="5" y="10" width="14" height="10" rx="1.5"/>' + P('M8 10V7a4 4 0 018 0v3')),
  key: svg('<circle cx="7.5" cy="12" r="3.5"/>' + P('M11 12h10M17 12v3M20 12v2')),
  hint: svg(P('M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z')),
  terminal: svg('<rect x="5" y="3" width="14" height="18" rx="1.5"/><rect x="7.5" y="5.5" width="9" height="5" rx=".5"/>' + P('M8.5 14h1M11.5 14h1M14.5 14h1M8.5 17h1M11.5 17h1M14.5 17h1')),
  unlock: svg('<rect x="5" y="10" width="14" height="10" rx="1.5"/>' + P('M8 10V7a4 4 0 017.5-2')),
  hand: svg(P('M8 13V5.5a1.5 1.5 0 013 0V11m0-1.5v-6a1.5 1.5 0 013 0V11m0-4.5a1.5 1.5 0 013 0V13c0 4-2.5 7-6.5 7S6 18 5 16l-2-4a1.5 1.5 0 012.6-1.5L8 13')),
  eye: svg(P('M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z') + '<circle cx="12" cy="12" r="2.5"/>'),
  flashlight: svg(P('M9 3h6l-1 6h-4zM10 9h4v11a2 2 0 01-4 0z') + P('M12 13v2')),
  journal: svg(P('M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3z') + P('M5 17a3 3 0 013-3h11M9 8h6')),
  close: svg(P('M6 6l12 12M18 6L6 18')),
  zoomIn: svg('<circle cx="11" cy="11" r="6"/>' + P('M20 20l-4.5-4.5M11 8v6M8 11h6')),
  zoomOut: svg('<circle cx="11" cy="11" r="6"/>' + P('M20 20l-4.5-4.5M8 11h6')),
  flip: svg(P('M4 9a8 8 0 0114-3l2 2M20 15a8 8 0 01-14 3l-2-2') + P('M20 4v4h-4M4 20v-4h4')),
  door: svg(P('M6 21V4a1 1 0 011-1h10a1 1 0 011 1v17M3 21h18') + '<circle cx="14.5" cy="12" r=".8"/>'),
  computer: svg('<rect x="3" y="4" width="18" height="12" rx="1"/>' + P('M8 20h8M12 16v4')),
  doc: svg(P('M6 3h8l4 4v14H6z') + P('M14 3v4h4M9 12h6M9 16h6')),
  power: svg(P('M12 3v9') + P('M6.3 6.3a8 8 0 1011.4 0')),
  drawer: svg('<rect x="3" y="5" width="18" height="14" rx="1"/>' + P('M3 12h18M10 8.5h4M10 15.5h4')),
  map: svg(P('M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z') + P('M9 3v15M15 6v15')),
  back: svg(P('M19 12H5M11 6l-6 6 6 6')),
  run: svg(P('M13 4a2 2 0 100 .1M10 21l2-6-3-3 2-5 4 3h3M6 13l3-3')),
  info: svg('<circle cx="12" cy="12" r="9"/>' + P('M12 11v6M12 7.5v.5')),
};

export function icon(name) {
  const span = document.createElement('span');
  span.className = 'ico-wrap';
  span.innerHTML = ICONS[name] || '';
  return span;
}

/** Trap Tab focus inside a dialog element; returns a release fn. */
export function trapFocus(root) {
  const sel = 'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';
  const onKey = (e) => {
    if (e.key !== 'Tab') return;
    const items = [...root.querySelectorAll(sel)].filter((x) => x.offsetParent !== null);
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  root.addEventListener('keydown', onKey);
  return () => root.removeEventListener('keydown', onKey);
}
