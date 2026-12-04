/**
 * Data-driven door configuration.
 * Change challenge assignments, labels or initial states here — the scene
 * reads this file, nothing about door meaning is hard-coded in the world.
 *
 * initial: state on a fresh session (saved state overrides it)
 * unlockWhen: { challenge } → door unlocks automatically when that challenge is solved
 * requiresKey: inventory item id → door is unlocked manually by the player holding that key.
 *              Each key opens exactly one door (data/items.js `opens`).
 * memory: id of the MemoryRecoveryCinematic played once when this door is unlocked with its key
 * lock: 'chains' adds the chain + padlock assembly while locked
 * wall: n | s | e | w — the wall of `room` the door is cut into (rotationY orients the leaves)
 */
export const DOORS = [
  {
    id: 'entrance',
    room: 'hall',
    to: 'central',
    position: [0, 0, 0],
    wall: 'n',
    width: 2.1,
    height: 3.5,
    double: true,
    initial: { locked: false, open: false },
    cinematic: true,
    label: { fr: 'Porte principale', en: 'Main door' },
  },
  {
    id: 'left',
    room: 'central',
    to: 'room-2026',
    position: [-2.3, 0, -13],
    wall: 'n',
    width: 1.15,
    height: 2.45,
    initial: { locked: true, open: false },
    lock: 'chains',
    requiresKey: 'key_2026_entry', // found in the Room I (2006) locker
    memory: 'memory-2006-2026',
    plaque: { fr: ['SALLE II', '2026'], en: ['ROOM II', '2026'] },
    label: { fr: 'Porte de 2026', en: '2026 door' },
    lockedHint: { fr: 'Cette porte nécessite une clé.', en: 'This door requires a key.' },
  },
  {
    id: 'center',
    room: 'central',
    to: 'room-2006',
    position: [0, 0, -13],
    wall: 'n',
    width: 1.15,
    height: 2.45,
    initial: { locked: false, open: true },
    plaque: { fr: ['SALLE I', '2006'], en: ['ROOM I', '2006'] },
    label: { fr: 'Salle 2006', en: 'Room 2006' },
  },
  {
    id: 'right',
    room: 'central',
    to: 'room-2046',
    position: [2.3, 0, -13],
    wall: 'n',
    width: 1.15,
    height: 2.45,
    initial: { locked: true, open: false },
    lock: 'chains',
    requiresKey: 'key_2046_entry', // found at the end of the Lost Memory Map
    plaque: { fr: ['SALLE III', '2046'], en: ['ROOM III', '2046'] },
    label: { fr: 'Porte de 2046', en: '2046 door' },
    lockedHint: { fr: 'Cette porte nécessite une clé.', en: 'This door requires a key.' },
  },
  {
    // Internal door of Room II: access to the Lost Memory Map.
    id: 'map',
    room: 'room-2026',
    to: 'memory-map',
    position: [-12, 0, -18],
    wall: 'w',
    rotationY: Math.PI / 2,
    width: 1.1,
    height: 2.4,
    style: 'metal',
    initial: { locked: true, open: false },
    lock: 'chains',
    requiresKey: 'key_memory_map',
    plaque: { fr: ['CARTOGRAPHIE', 'DES SOUVENIRS'], en: ['MEMORY', 'MAP'] },
    label: { fr: 'Porte de la cartographie', en: 'Memory map door' },
    lockedHint: { fr: 'Cette porte nécessite une clé.', en: 'This door requires a key.' },
  },
];
