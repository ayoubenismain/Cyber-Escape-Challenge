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
    // Optional hints, only shown when the player explicitly asks Mnémo.
    hints: [
      { fr: 'L’archiviste parle de ses fichiers personnels. Le dossier « Mes documents » de l’ordinateur mérite une visite.', en: 'The archivist mentions personal files. The computer’s “My Documents” folder is worth a visit.' },
      { fr: 'Le rapport donne une adresse. Ouvrez-la dans le navigateur Horizon.', en: 'The report gives an address. Open it in the Horizon browser.' },
      { fr: 'Ce que la page affiche n’est qu’une partie de ce qu’elle contient. Les navigateurs de 2006 savaient montrer le code source.', en: 'What the page shows is only part of what it contains. 2006 browsers could show the source code.' },
      { fr: 'Le code se saisit sur le terminal de restauration fixé au mur, près du casier.', en: 'The code is entered on the restoration terminal on the wall, next to the locker.' },
    ],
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
