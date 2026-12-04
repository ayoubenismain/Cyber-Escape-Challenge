/**
 * Data-driven door configuration.
 * Change challenge assignments, labels or initial states here — the scene
 * reads this file, nothing about door meaning is hard-coded in the world.
 *
 * initial: state on a fresh session (saved state overrides it)
 * unlockWhen: { challenge } → door unlocks automatically when that challenge is solved
 * lock: 'chains' adds the chain + padlock assembly while locked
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
    to: 'vestibule-left',
    position: [-2.3, 0, -13],
    wall: 'n',
    width: 1.15,
    height: 2.45,
    initial: { locked: true, open: false },
    lock: 'chains',
    unlockWhen: { challenge: 'demo-2006-web' },
    plaque: { fr: ['SALLE II', '2027 – 2045'], en: ['ROOM II', '2027 – 2045'] },
    label: { fr: 'Porte de la salle II', en: 'Door to room II' },
    lockedHint: {
      fr: 'Chaînes et cadenas. Le protocole de quarantaine verrouille cette salle tant qu’une mémoire n’a pas été restaurée.',
      en: 'Chains and a padlock. The quarantine protocol keeps this room locked until a memory is restored.',
    },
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
    to: 'vestibule-right',
    position: [2.3, 0, -13],
    wall: 'n',
    width: 1.15,
    height: 2.45,
    initial: { locked: true, open: false },
    lock: 'chains',
    unlockWhen: { challenge: 'placeholder-room-3' },
    plaque: { fr: ['SALLE III', '2046'], en: ['ROOM III', '2046'] },
    label: { fr: 'Porte de la salle III', en: 'Door to room III' },
    lockedHint: {
      fr: 'Verrouillée. Cette salle s’ouvrira lorsque les archives précédentes seront restaurées.',
      en: 'Locked. This room will open once the previous archives are restored.',
    },
  },
  {
    id: 'archive-2007',
    room: 'room-2006',
    to: null, // not built yet — future room
    position: [1.5, 0, -24],
    wall: 'n',
    width: 1.1,
    height: 2.4,
    initial: { locked: true, open: false },
    lock: 'chains',
    unlockWhen: null, // assign a challenge id here in a later phase
    label: { fr: 'Porte des archives 2007', en: '2007 archives door' },
    lockedHint: {
      fr: 'Les archives suivantes sont encore scellées.',
      en: 'The next archives are still sealed.',
    },
  },
];
