/**
 * Collectible inventory items (persisted in GameState.inventory).
 * `opens` links a key to the single door it unlocks (data/doors.js requiresKey).
 * Keys are internal Cyber Escape progression — they are NOT Fragments
 * (the shared museum currency is only ever granted by the backend).
 */
export const ITEMS = {
  key_2026_entry: {
    kind: 'key',
    model: 'antique',
    opens: 'left',
    name: { fr: 'Clé de 2026', en: '2026 key' },
    description: {
      fr: 'Une lourde clé de fer forgé, piquée de rouille. Une étiquette de carton y est nouée : « SALLE II — 2026 ». Elle correspond au cadenas de la porte de gauche du Hall du Temps.',
      en: 'A heavy wrought-iron key, pitted with rust. A cardboard tag is tied to it: “ROOM II — 2026”. It matches the padlock on the left door of the Hall of Time.',
    },
  },
  key_memory_map: {
    kind: 'key',
    model: 'modern',
    opens: 'map',
    name: { fr: 'Clé de la cartographie', en: 'Memory map key' },
    description: {
      fr: 'Une clé de sûreté moderne, en laiton nickelé, avec une étiquette plastifiée : « CARTO — accès restreint ». Elle n’ouvre que la porte intérieure de la salle 2026.',
      en: 'A modern nickel-plated security key with a laminated tag: “MAP — restricted access”. It only opens the inner door of the 2026 room.',
    },
  },
  key_2046_entry: {
    kind: 'key',
    model: 'future',
    opens: 'right',
    name: { fr: 'Clé de 2046', en: '2046 key' },
    description: {
      fr: 'Une clé d’un métal inconnu, traversée d’une veine de lumière pâle. Gravé sur la tige : « 2046 ». Elle ouvre la porte de droite du Hall du Temps.',
      en: 'A key of an unfamiliar metal, crossed by a vein of pale light. Engraved on the shank: “2046”. It opens the right door of the Hall of Time.',
    },
  },
  communicator: {
    kind: 'device',
    name: { fr: 'Communicateur d’archives', en: 'Archive communicator' },
    description: {
      fr: 'Un terminal portable relié à Mnémo AI. Il donne accès à l’assistant et à la carte des souvenirs pendant l’exploration.',
      en: 'A handheld terminal linked to Mnémo AI. It gives access to the assistant and the memory map while exploring.',
    },
  },
};

/** Legacy ids (older saves) → current ids. */
export const ITEM_ALIASES = { 'key-room2': 'key_2026_entry' };
