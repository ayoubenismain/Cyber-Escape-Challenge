import { strings } from './strings.js';

let lang = 'fr';
const listeners = new Set();

export function setLanguage(next) {
  lang = strings[next] ? next : 'fr';
  document.documentElement.lang = lang;
  for (const fn of listeners) fn(lang);
}

export const getLanguage = () => lang;
export const onLanguageChange = (fn) => (listeners.add(fn), () => listeners.delete(fn));

/** Translate a UI key, with optional {placeholders}. */
export function t(key, vars) {
  let s = strings[lang]?.[key] ?? strings.fr[key] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
  return s;
}

/** Resolve a localized content value: either a plain string or { fr, en }. */
export function tr(value) {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  return value[lang] ?? value.fr ?? Object.values(value)[0] ?? '';
}
