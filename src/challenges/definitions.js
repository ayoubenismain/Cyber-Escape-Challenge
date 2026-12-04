/**
 * Challenge definitions.
 *
 * ⚠️ PLACEHOLDERS ONLY. The real cybersecurity puzzles are not decided yet.
 * These entries exist to exercise the pipeline end-to-end:
 *   physical clue → virtual computer → answer submission → validation →
 *   effects (unlock door, restore memory, lifecycle events).
 *
 * validation.mode
 *   'mock'   → validated locally against a SHA-256 hash. DEVELOPMENT ONLY —
 *              a hash in the client is not a secret; the production build must
 *              use 'remote' so the backend validates answers and issues rewards.
 *   'remote' → POSTed to the museum backend through the integration adapter.
 *
 * effects run client-side only for presentation (door animation, Mnémo line).
 * Fragment rewards are NEVER granted here: the backend decides.
 */
export const CHALLENGES = [
  {
    id: 'demo-2006-web',
    placeholder: true,
    room: 'room-2006',
    category: 'web',
    title: { fr: 'Archive 2006 — Mémoire du web (démo)', en: '2006 Archive — Web memory (demo)' },
    brief: {
      fr: 'DÉMONSTRATION : le site d’archives du musée a été corrompu. Retrouvez le code de restauration en croisant le site (code source) et les documents de la salle.',
      en: 'DEMO: the museum’s archive website was corrupted. Find the restoration code by cross-checking the website (page source) and the room’s documents.',
    },
    answerFormat: { fr: 'Format : XXXXX-0000', en: 'Format: XXXXX-0000' },
    normalize: 'upper-trim',
    validation: { mode: 'mock', sha256: 'e1a9c328958913624922b92c373a35b66a23cc1a8128c4b50551513c43c6456e' },
    hints: [
      { fr: 'Les navigateurs de 2006 permettaient d’afficher le code source d’une page.', en: '2006 browsers let you view a page’s source.' },
      { fr: 'Un commentaire HTML renvoie vers un meuble de la salle.', en: 'An HTML comment points to a piece of furniture in the room.' },
    ],
    effects: [
      { type: 'restoreMemory', memory: 'web-2006' },
      { type: 'unlockDoor', door: 'left' },
      { type: 'narrate', line: 'solved-demo' },
    ],
  },
  {
    id: 'placeholder-room-3',
    placeholder: true,
    room: 'room-2006',
    category: 'tbd',
    hidden: true, // not shown in the restoration console yet
    title: { fr: 'Salle III (à définir)', en: 'Room III (to be defined)' },
    brief: { fr: 'À définir.', en: 'To be defined.' },
    validation: { mode: 'mock', sha256: null },
    effects: [{ type: 'unlockDoor', door: 'right' }],
  },
];
