/**
 * Challenge definitions (data only).
 *
 * content.flag
 *   The flag a player can *discover* in the simulated world (here: an HTML
 *   comment in the simulated archives.html source). It is intentionally
 *   present in the client — it is part of the puzzle, not a secret.
 *   It is read from here by the simulated website, so changing the flag is a
 *   one-line edit.
 *
 * validation.mode
 *   'mock'   → validated locally against content.flag (or validation.sha256).
 *              DEVELOPMENT ONLY.
 *   'remote' → POSTed to the museum backend through the integration adapter.
 *              In production the backend owns its own copy of the expected
 *              flag, validates independently and is the only party allowed to
 *              issue the Fragment reward (once per session + challenge).
 *
 * effects
 *   Client-side presentation only (unlock the physical cabinet, Mnémo line).
 *   No reward is ever granted by the client.
 */
export const CHALLENGES = [
  {
    id: 'room2006-web',
    room: 'room-2006',
    category: 'web',
    title: { fr: 'Archive 2006 — Derrière le web visible', en: '2006 Archive — Behind the visible web' },
    brief: {
      fr: 'Une page web ne se résume pas à ce que le navigateur affiche.',
      en: 'A web page is more than what the browser displays.',
    },
    content: {
      flag: 'MNEMO{behind_the_visible_web}',
      page: 'http://www.musee-memoire.fr/archives.html',
    },
    answerFormat: { fr: 'MNEMO{…}', en: 'MNEMO{…}' },
    normalize: 'upper-trim',
    validation: { mode: 'mock' },
    // Optional hints keyed by mission stage — only shown when the player asks Mnémo.
    hints: {
      note: { fr: 'Quelqu’un a laissé un mot dans cette salle. Regardez les murs.', en: 'Someone left a note in this room. Look at the walls.' },
      files: { fr: 'L’archiviste parle de ses fichiers personnels : allumez l’ordinateur et ouvrez « Mes documents ».', en: 'The archivist mentions personal files: power on the computer and open “My Documents”.' },
      web: { fr: 'Le rapport donne une adresse. Ouvrez-la dans le navigateur Horizon.', en: 'The report gives an address. Open it in the Horizon browser.' },
      source: { fr: 'Ce que la page affiche n’est qu’une partie de ce qu’elle contient. Un clic droit sur la page peut aider.', en: 'What the page shows is only part of what it contains. Right-clicking the page may help.' },
      terminal: { fr: 'Le code se saisit sur un appareil fixé au mur de la salle, près d’un casier.', en: 'The code is entered on a device mounted on the room’s wall, next to a locker.' },
      cabinet: { fr: 'Le casier est déverrouillé. Ouvrez-le.', en: 'The locker is unlocked. Open it.' },
      key: { fr: 'Quelque chose repose sur le coussin, dans le casier.', en: 'Something rests on the cushion inside the locker.' },
      door: { fr: 'L’étiquette dit « SALLE II ». Retournez au Hall du Temps : porte de gauche.', en: 'The tag says “SALLE II”. Go back to the Hall of Time: the left door.' },
      enter: { fr: 'La porte de la salle II est ouverte. Entrez.', en: 'The door to room II is open. Walk in.' },
    },
    effects: [
      { type: 'unlockCabinet', cabinet: 'cabinet-2006' },
      { type: 'narrate', line: 'flag-validated' },
    ],
  },
  {
    id: 'placeholder-room-3',
    placeholder: true,
    room: 'room-3',
    category: 'tbd',
    hidden: true,
    title: { fr: 'Salle III (à définir)', en: 'Room III (to be defined)' },
    brief: { fr: 'À définir.', en: 'To be defined.' },
    validation: { mode: 'mock' },
    effects: [{ type: 'unlockDoor', door: 'right' }],
  },
];
