/** Room metadata (used by HUD, 2D mode and integration events). */
export const ROOMS = {
  hall: {
    name: { fr: 'Hall d’entrée', en: 'Entrance hall' },
    description: {
      fr: 'Un hall voûté, poussiéreux. Un tapis élimé mène à une grande porte à double battant surmontée d’un sablier sculpté.',
      en: 'A dusty vaulted hall. A worn runner leads to a great double door crowned with a carved hourglass.',
    },
  },
  central: {
    name: { fr: 'Hall du Temps — salle des trois portes', en: 'Hall of Time — room of three doors' },
    description: {
      fr: 'Trois portes de bois sur un mur de pierre fissuré. Celles de gauche et de droite sont enchaînées ; celle du centre est entrouverte et laisse passer une lumière chaude.',
      en: 'Three wooden doors in a cracked stone wall. The left and right ones are chained; the centre one stands ajar, letting warm light through.',
    },
  },
  'room-2006': {
    name: { fr: 'Salle I — 2006', en: 'Room I — 2006' },
    description: {
      fr: 'Un bureau d’archiviste reconstitué. Sur une table de bois brut : un écran cathodique beige, une unité centrale, des papiers. Une note est épinglée au mur ; un casier verrouillé et un terminal sont fixés près d’une porte enchaînée.',
      en: 'A reconstructed archivist’s office. On a rough wooden table: a beige CRT monitor, a tower, papers. A note is pinned to the wall; a locked locker and a terminal sit by a chained door.',
    },
  },
  'vestibule-left': {
    name: { fr: 'Salle II — vestibule', en: 'Room II — vestibule' },
    description: {
      fr: 'Le vestibule de la salle II. La salle elle-même est encore en restauration (prochain chapitre).',
      en: 'The vestibule of room II. The room itself is still being restored (next chapter).',
    },
  },
  'vestibule-right': {
    name: { fr: 'Salle III — vestibule', en: 'Room III — vestibule' },
    description: {
      fr: 'Un vestibule obscur. La salle III n’est pas encore construite.',
      en: 'A dark vestibule. Room III is not built yet.',
    },
  },
};

/**
 * Ordered objectives. The HUD only ever moves forward through this list
 * (Game.setObjective), so a player who skips ahead is never sent backwards.
 * Kept deliberately vague: they point at *where* to look, never at the answer.
 */
export const OBJECTIVES = [
  { id: 'enter', text: { fr: 'Entrez dans le musée.', en: 'Enter the museum.' } },
  { id: 'explore', text: { fr: 'Explorez le Hall du Temps.', en: 'Explore the Hall of Time.' } },
  { id: 'explore-2006', text: { fr: 'Explorez la salle de 2006.', en: 'Explore the 2006 room.' } },
  { id: 'read-note', text: { fr: 'Examinez la note de l’archiviste.', en: 'Examine the archivist’s note.' } },
  { id: 'search-files', text: { fr: 'Fouillez les fichiers de l’ordinateur.', en: 'Search the computer’s files.' } },
  { id: 'investigate-web', text: { fr: 'Enquêtez sur les archives numériques.', en: 'Investigate the digital archives.' } },
  { id: 'find-code', text: { fr: 'Trouvez le code de restauration.', en: 'Find the restoration code.' } },
  { id: 'find-terminal', text: { fr: 'Localisez le terminal de restauration.', en: 'Locate the restoration terminal.' } },
  { id: 'open-cabinet', text: { fr: 'Ouvrez le casier déverrouillé.', en: 'Open the unlocked locker.' } },
  { id: 'take-key', text: { fr: 'Récupérez la clé.', en: 'Take the key.' } },
  { id: 'return-hall', text: { fr: 'Retournez dans le Hall du Temps.', en: 'Return to the Hall of Time.' } },
  { id: 'unlock-door', text: { fr: 'Déverrouillez la porte suivante.', en: 'Unlock the next door.' } },
  { id: 'enter-next', text: { fr: 'Entrez dans la salle suivante.', en: 'Enter the next room.' } },
  { id: 'room2-reached', text: { fr: 'Salle II atteinte — la suite au prochain chapitre.', en: 'Room II reached — to be continued.' } },
];

/** Mnémo lines (subtitled; a synthetic voice blip plays on the narration bus). */
export const NARRATION = {
  intro: [
    { fr: '…visiteur ? Ici Mnémo. Mes archives… sont… corrompues.', en: '…visitor? This is Mnémo. My archives… are… corrupted.' },
    { fr: 'Aidez-moi à retrouver la mémoire. Entrez, je vous prie.', en: 'Help me recover my memory. Please, come in.' },
  ],
  central: [
    { fr: 'Trois salles. Deux sont sous quarantaine. Seule la première… répond encore.', en: 'Three rooms. Two are quarantined. Only the first… still responds.' },
  ],
  room2006: [
    { fr: '2006. Je me souviens de ce bureau. Quelqu’un a laissé un mot… quelque part.', en: '2006. I remember this office. Someone left a note… somewhere.' },
  ],
  booted: [
    { fr: 'Le système démarre. L’archiviste parlait de ses fichiers personnels…', en: 'The system is starting. The archivist mentioned personal files…' },
  ],
  'flag-validated': [
    { fr: 'Code accepté. J’entends un mécanisme… le casier.', en: 'Code accepted. I hear a mechanism… the locker.' },
  ],
  'key-collected': [
    { fr: 'Cette clé… elle ouvre la salle II. Retournons au Hall du Temps.', en: 'This key… it opens room II. Let’s go back to the Hall of Time.' },
  ],
  'door-unlocked': [
    { fr: 'La salle de 2006 est restaurée. Un fragment de ma mémoire revient.', en: 'The 2006 room is restored. A fragment of my memory returns.' },
  ],
  'room2-reached': [
    { fr: 'Salle II… encore en restauration. Nous reviendrons, visiteur.', en: 'Room II… still being restored. We will come back, visitor.' },
  ],
  locked: [
    { fr: 'Quarantaine active. Ces chaînes ne céderont qu’avec la bonne clé.', en: 'Quarantine active. These chains will only yield to the right key.' },
  ],
};

/** Optional Mnémo hints for the active room — only shown when the player asks. */
export const HINT_CHALLENGE = { 'room-2006': 'room2006-web' };
