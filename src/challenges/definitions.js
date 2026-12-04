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
 *   Client-side presentation only (unlock a physical cabinet, Mnémo line).
 *   Doors are never opened by a challenge: keys found in cabinets open them.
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
      door: { fr: 'L’étiquette dit « SALLE II — 2026 ». Retournez au Hall du Temps : porte de gauche.', en: 'The tag says “ROOM II — 2026”. Go back to the Hall of Time: the left door.' },
    },
    effects: [
      { type: 'unlockCabinet', cabinet: 'cabinet-2006' },
      { type: 'narrate', line: 'flag-validated' },
    ],
  },
  {
    id: 'room2026-command',
    room: 'room-2026',
    category: 'crypto-reverse',
    title: { fr: 'La Mémoire Connectée', en: 'The Connected Memory' },
    brief: {
      fr: 'Une commande a été transformée deux fois. Comprenez le programme, inversez les transformations.',
      en: 'A command was transformed twice. Understand the program, reverse the transformations.',
    },
    // Discoverable in-world: payload.txt holds base64(rot13(command)), computed in data/computer2026.js.
    content: { flag: 'open map' },
    answerFormat: { fr: 'une courte commande', en: 'a short command' },
    normalize: 'lower-trim-space',
    validation: { mode: 'mock' },
    hints: {
      network: { fr: 'Le poste est déconnecté du réseau interne. Cherchez un câble près du bureau.', en: 'The workstation is disconnected from the internal network. Look for a cable near the desk.' },
      port: { fr: 'Le câble Ethernet se branche sur le routeur des archives, pas sur la prise murale.', en: 'The Ethernet cable plugs into the archive router, not into the wall socket.' },
      files: { fr: 'Une note parle d’un programme de diagnostic. Ouvrez Documents › Diagnostics sur l’ordinateur.', en: 'A note mentions a diagnostic program. Open Documents › Diagnostics on the computer.' },
      decode1: { fr: 'Examinez le fichier Python. Les données ont été transformées deux fois.', en: 'Examine the Python file. The data was transformed twice.' },
      decode2: { fr: 'Pour retrouver le message original, vous devez inverser l’ordre des transformations.', en: 'To recover the original message, you must reverse the order of the transformations.' },
      decode3: { fr: 'Commencez par décoder le Base64, puis appliquez ROT13 (l’outil Archive Decoder est sur le bureau).', en: 'Decode the Base64 first, then apply ROT13 (the Archive Decoder tool is on the desktop).' },
      decode4: { fr: 'Le résultat doit correspondre à une courte commande en anglais.', en: 'The result should be a short command in English.' },
      ai: { fr: 'Transmettez la commande retrouvée à Mnémo AI, dans l’application de conversation.', en: 'Send the recovered command to Mnémo AI, in the chat application.' },
      terminal: { fr: 'Le terminal d’accès est fixé au mur ouest, au-dessus du casier.', en: 'The access terminal is mounted on the west wall, above the locker.' },
      cabinet: { fr: 'Le casier est déverrouillé. Ouvrez-le.', en: 'The locker is unlocked. Open it.' },
      key: { fr: 'La clé repose dans le casier.', en: 'The key lies inside the locker.' },
      door: { fr: 'La porte intérieure de la cartographie est dans le mur ouest.', en: 'The memory map door is in the west wall.' },
    },
    effects: [
      { type: 'unlockCabinet', cabinet: 'cabinet-2026' },
      { type: 'narrate', line: 'command-validated' },
    ],
  },
  {
    // Hook for the Room III (2046) final challenge — intentionally not designed yet.
    id: 'room2046-final',
    placeholder: true,
    room: 'room-2046',
    category: 'tbd',
    hidden: true,
    title: { fr: 'Salle III (à définir)', en: 'Room III (to be defined)' },
    brief: { fr: 'À définir.', en: 'To be defined.' },
    validation: { mode: 'mock' },
    effects: [],
  },
];
