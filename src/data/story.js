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
    name: { fr: 'Salle des trois portes', en: 'Room of three doors' },
    description: {
      fr: 'Trois portes de bois sur un mur de pierre fissuré. Celles de gauche et de droite sont enchaînées ; celle du centre est entrouverte et laisse passer une lumière chaude.',
      en: 'Three wooden doors in a cracked stone wall. The left and right ones are chained; the centre one stands ajar, letting warm light through.',
    },
  },
  'room-2006': {
    name: { fr: 'Salle I — 2006', en: 'Room I — 2006' },
    description: {
      fr: 'Un bureau d’archiviste reconstitué. Sur une table de bois brut : un écran cathodique beige, une unité centrale, des papiers. Une autre porte enchaînée.',
      en: 'A reconstructed archivist’s office. On a rough wooden table: a beige CRT monitor, a tower, papers. Another chained door.',
    },
  },
  'vestibule-left': {
    name: { fr: 'Salle II — vestibule', en: 'Room II — vestibule' },
    description: {
      fr: 'Un vestibule obscur. La salle II est encore en cours de restauration (prochaine phase).',
      en: 'A dark vestibule. Room II is still being restored (next phase).',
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

/** Ordered objectives; advanced by the ObjectiveTracker from game events. */
export const OBJECTIVES = [
  { id: 'enter', text: { fr: 'Entrez dans le musée', en: 'Enter the museum' } },
  { id: 'explore', text: { fr: 'Explorez la salle des trois portes', en: 'Explore the room of three doors' } },
  { id: 'find-computer', text: { fr: 'Trouvez le poste de l’archiviste (salle 2006)', en: 'Find the archivist’s workstation (room 2006)' } },
  { id: 'power', text: { fr: 'Allumez l’ordinateur', en: 'Power on the computer' } },
  { id: 'investigate', text: { fr: 'Croisez les indices du poste et de la salle', en: 'Cross-check clues from the computer and the room' } },
  { id: 'restored', text: { fr: 'Mémoire restaurée — la salle II est ouverte', en: 'Memory restored — room II is open' } },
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
    { fr: '2006. Je me souviens de ce bureau. L’ordinateur… il contient peut-être un fragment.', en: '2006. I remember this office. The computer… it might hold a fragment.' },
  ],
  booted: [
    { fr: 'Le système démarre. Fouillez-le, mais n’oubliez pas la pièce autour de vous.', en: 'The system is starting. Search it — but don’t forget the room around you.' },
  ],
  'solved-demo': [
    { fr: 'Ce fragment… oui. Je me souviens. Merci. Une porte vient de céder.', en: 'This fragment… yes. I remember. Thank you. A door just gave way.' },
  ],
  locked: [
    { fr: 'Quarantaine active. Il me faut d’abord une mémoire restaurée.', en: 'Quarantine active. I need a restored memory first.' },
  ],
};
