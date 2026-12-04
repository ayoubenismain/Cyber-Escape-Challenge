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
      fr: 'Trois portes de bois sur un mur de pierre fissuré : 2026 à gauche, 2006 au centre, 2046 à droite.',
      en: 'Three wooden doors in a cracked stone wall: 2026 on the left, 2006 in the centre, 2046 on the right.',
    },
  },
  'room-2006': {
    name: { fr: 'Salle I — 2006', en: 'Room I — 2006' },
    description: {
      fr: 'Un bureau d’archiviste reconstitué. Sur une table de bois brut : un écran cathodique beige, une unité centrale, des papiers. Une note est épinglée au mur ; un casier verrouillé et un terminal sont fixés près d’un panneau d’exposition.',
      en: 'A reconstructed archivist’s office. On a rough wooden table: a beige CRT monitor, a tower, papers. A note is pinned to the wall; a locked locker and a terminal sit beside an exhibit panel.',
    },
  },
  'room-2026': {
    name: { fr: 'Salle II — 2026', en: 'Room II — 2026' },
    description: {
      fr: 'Un laboratoire de recherche en IA installé dans le musée : poste de travail moderne, routeur, étagères métalliques, écrans d’exposition. Une porte intérieure verrouillée mène à la cartographie des souvenirs.',
      en: 'An AI research lab installed inside the museum: a modern workstation, a router, metal shelving, exhibit screens. A locked inner door leads to the memory map.',
    },
  },
  'memory-map': {
    name: { fr: 'Cartographie des souvenirs', en: 'The memory map' },
    description: {
      fr: 'Des couloirs d’archives cachés, entre 2026 et 2046. Des repères lumineux jalonnent le chemin des souvenirs.',
      en: 'Hidden archive corridors between 2026 and 2046. Glowing landmarks mark the path of memories.',
    },
  },
  'room-2046': {
    name: { fr: 'Salle III — 2046', en: 'Room III — 2046' },
    description: {
      fr: 'Une exposition de recherche imaginée pour 2046, installée sous les voûtes du musée : robots, instruments scientifiques et un poste Horizon 46. (Scénario imaginé.)',
      en: 'An imagined 2046 research exhibition under the museum’s vaults: robots, scientific instruments and a Horizon 46 station. (Imagined scenario.)',
    },
  },
};

/** Legacy room ids from older saves. */
export const ROOM_ALIASES = { 'vestibule-left': 'room-2026', 'vestibule-right': 'room-2046' };

/**
 * Ordered objectives. The HUD only ever moves forward through this list
 * (Game.setObjective), so a player who skips ahead is never sent backwards.
 * Kept deliberately vague: they point at *where* to look, never at the answer.
 */
export const OBJECTIVES = [
  { id: 'enter', text: { fr: 'Entrez dans le musée.', en: 'Enter the museum.' } },
  { id: 'explore', text: { fr: 'Explorez le Hall du Temps.', en: 'Explore the Hall of Time.' } },
  { id: 'explore-2006', text: { fr: 'Retrouvez les souvenirs de 2006.', en: 'Recover the memories of 2006.' } },
  { id: 'read-note', text: { fr: 'Examinez la note de l’archiviste.', en: 'Examine the archivist’s note.' } },
  { id: 'search-files', text: { fr: 'Fouillez les fichiers de l’ordinateur.', en: 'Search the computer’s files.' } },
  { id: 'investigate-web', text: { fr: 'Enquêtez sur les archives numériques.', en: 'Investigate the digital archives.' } },
  { id: 'find-code', text: { fr: 'Trouvez le code de restauration.', en: 'Find the restoration code.' } },
  { id: 'find-terminal', text: { fr: 'Localisez le terminal de restauration.', en: 'Locate the restoration terminal.' } },
  { id: 'open-cabinet', text: { fr: 'Ouvrez le casier déverrouillé.', en: 'Open the unlocked locker.' } },
  { id: 'take-key', text: { fr: 'Récupérez la clé de la salle suivante.', en: 'Take the next room’s key.' } },
  { id: 'return-hall', text: { fr: 'Retrouvez le Hall du Temps.', en: 'Return to the Hall of Time.' } },
  { id: 'unlock-door', text: { fr: 'Déverrouillez la porte de 2026.', en: 'Unlock the 2026 door.' } },
  { id: 'explore-2026', text: { fr: 'Explorez les technologies de 2026.', en: 'Explore the technologies of 2026.' } },
  { id: 'restore-network', text: { fr: 'Rétablissez la connexion réseau.', en: 'Restore the network connection.' } },
  { id: 'plug-cable', text: { fr: 'Branchez le câble Ethernet sur le bon port.', en: 'Plug the Ethernet cable into the right port.' } },
  { id: 'examine-diagnostics', text: { fr: 'Examinez les fichiers de diagnostic.', en: 'Examine the diagnostic files.' } },
  { id: 'decode-command', text: { fr: 'Déchiffrez la commande.', en: 'Decode the command.' } },
  { id: 'talk-ai', text: { fr: 'Communiquez avec Mnémo AI.', en: 'Talk to Mnémo AI.' } },
  { id: 'validate-command', text: { fr: 'Validez la commande au terminal.', en: 'Validate the command at the terminal.' } },
  { id: 'open-cabinet-2026', text: { fr: 'Ouvrez le casier.', en: 'Open the locker.' } },
  { id: 'take-map-key', text: { fr: 'Récupérez la clé de la carte.', en: 'Take the map key.' } },
  { id: 'unlock-map-door', text: { fr: 'Déverrouillez la porte de la cartographie.', en: 'Unlock the memory map door.' } },
  { id: 'explore-map', text: { fr: 'Explorez la cartographie des souvenirs.', en: 'Explore the memory map.' } },
  { id: 'find-last-memory', text: { fr: 'Retrouvez le dernier souvenir.', en: 'Find the last memory.' } },
  { id: 'take-2046-key', text: { fr: 'Récupérez la clé de 2046.', en: 'Take the 2046 key.' } },
  { id: 'unlock-2046', text: { fr: 'Déverrouillez la porte de 2046.', en: 'Unlock the 2046 door.' } },
  { id: 'discover-2046', text: { fr: 'Découvrez les technologies du futur.', en: 'Discover the technologies of the future.' } },
];

/** Mnémo lines (subtitled; a synthetic voice blip plays on the narration bus). */
export const NARRATION = {
  intro: [
    { fr: '…visiteur ? Ici Mnémo. Mes archives… sont… corrompues.', en: '…visitor? This is Mnémo. My archives… are… corrupted.' },
    { fr: 'Aidez-moi à retrouver la mémoire. Entrez, je vous prie.', en: 'Help me recover my memory. Please, come in.' },
  ],
  central: [
    { fr: 'Trois portes, trois époques : 2006, 2026, 2046. Seule la première… répond encore.', en: 'Three doors, three eras: 2006, 2026, 2046. Only the first… still responds.' },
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
    { fr: 'Cette clé… elle ouvre la porte de 2026. Retournons au Hall du Temps.', en: 'This key… it opens the 2026 door. Let’s go back to the Hall of Time.' },
  ],
  room2026: [
    { fr: '2026… Ce laboratoire est resté coupé du réseau. Sans connexion, mon double de 2026 ne peut pas vous parler.', en: '2026… This lab was cut off from the network. Without a connection, my 2026 counterpart can’t talk to you.' },
  ],
  'pc26-offline': [
    { fr: 'Le poste démarre… mais il est hors ligne. Sans réseau, Mnémo AI reste muet.', en: 'The station boots… but it is offline. Without a network, Mnémo AI stays silent.' },
  ],
  'network-connected': [
    { fr: 'Connexion rétablie. Mnémo AI est de nouveau joignable depuis le poste.', en: 'Connection restored. Mnémo AI can be reached from the workstation again.' },
  ],
  'command-validated': [
    { fr: 'Commande validée. Le casier s’est déverrouillé.', en: 'Command validated. The locker is unlocked.' },
  ],
  'map-key-collected': [
    { fr: 'La clé de la cartographie. La porte intérieure, à l’ouest.', en: 'The map key. The inner door, to the west.' },
  ],
  'map-entered': [
    { fr: 'La carte s’est effacée… Seule l’entrée est encore visible. Prenez le communicateur, je vous guiderai.', en: 'The map has faded… Only the entrance is still visible. Take the communicator, I will guide you.' },
  ],
  room2046: [
    { fr: '2046… Ce n’est qu’un futur possible, visiteur. Rien n’y est écrit d’avance.', en: '2046… It is only one possible future, visitor. Nothing here is written in advance.' },
  ],
  locked: [
    { fr: 'Ces chaînes ne céderont qu’avec la bonne clé.', en: 'These chains will only yield to the right key.' },
  ],
};

/** Optional Mnémo hints for the active room — only shown when the player asks. */
export const HINT_CHALLENGE = { 'room-2006': 'room2006-web', 'room-2026': 'room2026-command' };
