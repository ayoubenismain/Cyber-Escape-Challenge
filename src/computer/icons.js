/**
 * Original pixel-ish desktop icons for the fictional "Horizon XP" OS,
 * drawn as inline SVG (no proprietary artwork).
 */
const S = (inner) => `<svg viewBox="0 0 32 32" aria-hidden="true">${inner}</svg>`;

export const OS_ICONS = {
  computer: S('<rect x="4" y="5" width="22" height="16" rx="2" fill="#d8d4c4" stroke="#5c5a50"/><rect x="7" y="8" width="16" height="10" fill="#3a6ea8"/><path d="M7 8h16v4H7z" fill="#5b8fcf"/><rect x="10" y="22" width="10" height="3" fill="#b9b5a5"/><rect x="6" y="25" width="18" height="3" rx="1" fill="#cfcbbb" stroke="#77746a"/>'),
  folder: S('<path d="M3 9h10l2 3h14v14H3z" fill="#e8c25c" stroke="#9a7a22"/><path d="M3 13h26v13H3z" fill="#f3d57a" stroke="#9a7a22"/>'),
  folderOpen: S('<path d="M3 9h10l2 3h12v4H3z" fill="#e8c25c" stroke="#9a7a22"/><path d="M5 16h26l-4 10H3z" fill="#f6dc8a" stroke="#9a7a22"/>'),
  browser: S('<circle cx="16" cy="16" r="12" fill="#3f7bc4" stroke="#1f4a7e"/><path d="M5 13c6-3 16-3 22 0M5 19c6 3 16 3 22 0M16 4c-5 6-5 18 0 24M16 4c5 6 5 18 0 24" stroke="#cfe2f6" fill="none"/><path d="M3 18c8-10 20-12 27-8" stroke="#e6b24a" stroke-width="2.5" fill="none"/>'),
  notepad: S('<rect x="7" y="4" width="18" height="24" fill="#fff" stroke="#6a6a6a"/><path d="M10 10h12M10 14h12M10 18h12M10 22h8" stroke="#7a8ab0"/><rect x="7" y="4" width="18" height="3" fill="#7fa6d8"/>'),
  terminal: S('<rect x="3" y="5" width="26" height="22" rx="1" fill="#111" stroke="#666"/><rect x="3" y="5" width="26" height="4" fill="#3c64a6"/><path d="M7 14l4 3-4 3M13 21h7" stroke="#cfcfcf" stroke-width="1.5" fill="none"/>'),
  restore: S('<circle cx="16" cy="16" r="12" fill="#2b2b26" stroke="#9a8456"/><path d="M11 8h10M11 24h10M12 8c0 5 4 5 4 8s-4 3-4 8M20 8c0 5-4 5-4 8s4 3 4 8" stroke="#d6c08c" stroke-width="1.4" fill="none"/>'),
  trash: S('<path d="M8 9h16l-2 19H10z" fill="#cfd6dc" stroke="#6b7680"/><rect x="6" y="6" width="20" height="3" rx="1" fill="#e6eaee" stroke="#6b7680"/><path d="M13 12v13M16 12v13M19 12v13" stroke="#8a96a0"/>'),
  text: S('<path d="M7 3h13l6 6v20H7z" fill="#fff" stroke="#6a6a6a"/><path d="M20 3v6h6" fill="#ddd" stroke="#6a6a6a"/><path d="M10 13h12M10 17h12M10 21h9" stroke="#8a8a8a"/>'),
  log: S('<path d="M7 3h13l6 6v20H7z" fill="#f4f1e6" stroke="#6a6a6a"/><path d="M20 3v6h6" fill="#ddd" stroke="#6a6a6a"/><path d="M10 13h12M10 17h12M10 21h9" stroke="#a04a3a"/>'),
  image: S('<rect x="4" y="6" width="24" height="20" fill="#fff" stroke="#6a6a6a"/><rect x="6" y="8" width="20" height="16" fill="#8fc0ea"/><path d="M6 24l7-8 5 5 3-3 5 6z" fill="#5a9a48"/><circle cx="21" cy="12" r="2" fill="#f4d35e"/>'),
  binary: S('<path d="M7 3h13l6 6v20H7z" fill="#e8e8e8" stroke="#6a6a6a"/><rect x="11" y="14" width="10" height="8" fill="#5a7ab0"/>'),
  drive: S('<rect x="4" y="11" width="24" height="11" rx="2" fill="#cfcbbb" stroke="#5c5a50"/><circle cx="23" cy="17" r="1.5" fill="#4caf50"/><path d="M7 17h10" stroke="#777"/>'),
  user: S('<rect x="2" y="2" width="28" height="28" rx="4" fill="#e8a64a" stroke="#fff" stroke-width="2"/><circle cx="16" cy="13" r="5" fill="#fff"/><path d="M7 27c1-6 5-8 9-8s8 2 9 8" fill="#fff"/>'),
  info: S('<circle cx="16" cy="16" r="12" fill="#3f7bc4" stroke="#1f4a7e"/><path d="M16 14v9M16 9v1.5" stroke="#fff" stroke-width="2.5"/>'),
  warn: S('<path d="M16 4l13 23H3z" fill="#f4d35e" stroke="#8a6a10"/><path d="M16 12v8M16 23v1.5" stroke="#333" stroke-width="2.5"/>'),
  power: S('<circle cx="16" cy="16" r="12" fill="#c6412a" stroke="#7a2010"/><path d="M16 8v8M11 11a7 7 0 1010 0" stroke="#fff" stroke-width="2" fill="none"/>'),
  logout: S('<circle cx="16" cy="16" r="12" fill="#e2a83a" stroke="#8a5a10"/><path d="M13 10v12M16 16h8M21 13l3 3-3 3" stroke="#fff" stroke-width="2" fill="none"/>'),
  // ---- Horizon 26 (flat, modern)
  ai: S('<rect x="3" y="3" width="26" height="26" rx="8" fill="#16323a"/><circle cx="16" cy="16" r="7" fill="none" stroke="#8fd8e6" stroke-width="2"/><circle cx="16" cy="16" r="2.4" fill="#8fd8e6"/><path d="M16 5v4M16 23v4M5 16h4M23 16h4" stroke="#8fd8e6" stroke-width="1.6" stroke-linecap="round"/>'),
  decoder: S('<rect x="3" y="3" width="26" height="26" rx="8" fill="#2a2440"/><path d="M9 12h6M9 16h10M9 20h7" stroke="#d6c9ff" stroke-width="2" stroke-linecap="round"/><path d="M20 10l4 3-4 3" stroke="#a8e6cf" stroke-width="2" fill="none" stroke-linecap="round"/>'),
  archive: S('<rect x="3" y="3" width="26" height="26" rx="8" fill="#3a2f22"/><rect x="8" y="9" width="16" height="5" rx="1.5" fill="#e3c48a"/><rect x="8" y="16" width="16" height="8" rx="1.5" fill="#c9a56a"/><path d="M14 19h4" stroke="#3a2f22" stroke-width="1.6" stroke-linecap="round"/>'),
  network: S('<rect x="3" y="3" width="26" height="26" rx="8" fill="#1d2a36"/><path d="M8 14a11 11 0 0116 0M11 17.5a6.5 6.5 0 0110 0" stroke="#8fd8e6" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="16" cy="21" r="2" fill="#8fd8e6"/>'),
};

export const osIcon = (name) => `<span class="os-ico">${OS_ICONS[name] || OS_ICONS.text}</span>`;

/** Classic arrow cursor as data URL (original drawing). */
export const CURSOR_URL = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="20" height="24" viewBox="0 0 20 24"><path d="M1 1v18l5-5 3.5 7.5 3-1.4L9 12.6h7z" fill="#fff" stroke="#000" stroke-width="1.2" stroke-linejoin="round"/></svg>')}") 1 1, default`;
export const CURSOR_HAND = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="22" height="24" viewBox="0 0 22 24"><path d="M7 1.5c1 0 1.7.7 1.7 1.7V10l1-.2V7.6c0-1 .7-1.6 1.6-1.6s1.6.7 1.6 1.6V10l1-.1V8.8c0-.9.7-1.6 1.6-1.6s1.6.7 1.6 1.6v1.6l.6-.1c.9 0 1.6.7 1.6 1.6v5.3c0 3.5-2.6 6.4-6.4 6.4h-1.5c-2.3 0-3.8-1-5-2.8L1.6 14.6c-.5-.8-.3-1.8.5-2.3.8-.5 1.8-.3 2.3.5l1 1.5V3.2c0-1 .7-1.7 1.6-1.7z" fill="#fff" stroke="#000" stroke-width="1.1"/></svg>')}") 6 1, pointer`;
