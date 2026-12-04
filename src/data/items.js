/**
 * Collectible inventory items (persisted in GameState.inventory).
 * `opens` links a key to the door it unlocks (see data/doors.js requiresKey).
 */
export const ITEMS = {
  'key-room2': {
    kind: 'key',
    opens: 'left',
    name: { fr: 'Clé de la salle II', en: 'Room II key' },
    description: {
      fr: 'Une lourde clé de fer forgé, piquée de rouille. Une étiquette de carton y est nouée : « SALLE II ». Son panneton correspond au cadenas de la porte de gauche du Hall du Temps.',
      en: 'A heavy wrought-iron key, pitted with rust. A cardboard tag is tied to it: “SALLE II”. Its bit matches the padlock on the left door of the Hall of Time.',
    },
  },
};
