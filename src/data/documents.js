/**
 * Physical documents that can be inspected in the world (and in 2D mode).
 * Plain-text paragraphs only (rendered with textContent — never as HTML).
 *
 * style: 'handwritten' | 'typed' | 'print'
 * clue:  id recorded in the journal when read (null = flavour only)
 * placeholder: true → content exists to demonstrate the mechanic; replace with
 *              the real puzzle material in the next phase.
 */
export const DOCUMENTS = {
  'hall-notice': {
    style: 'typed',
    title: { fr: 'Avis de fermeture', en: 'Closure notice' },
    paragraphs: {
      fr: [
        'MUSÉE DES SOUVENIRS DU FUTUR — Direction des archives',
        'Le 2 mars 2046, à 03 h 12, une intrusion a corrompu le cœur mémoriel du musée.',
        'Par mesure de précaution, le protocole de quarantaine a scellé les salles. Chaque salle ne pourra être rouverte qu’après restauration des mémoires qui la précèdent.',
        'Mnémo, notre guide, est gravement endommagé. Ne vous fiez pas entièrement à ce qu’il dit.',
        'Les visiteurs volontaires sont invités à poursuivre vers la salle des trois portes.',
      ],
      en: [
        'MUSEUM OF FUTURE MEMORIES — Archives department',
        'On 2 March 2046 at 03:12, an intrusion corrupted the museum’s memory core.',
        'As a precaution, the quarantine protocol sealed the rooms. Each room can only reopen once the memories before it are restored.',
        'Mnémo, our guide, is badly damaged. Do not fully trust what it says.',
        'Volunteer visitors are invited to continue to the room of three doors.',
      ],
    },
    signature: { fr: '— La conservatrice', en: '— The curator' },
    clue: 'story-quarantine',
  },
  'central-plan': {
    style: 'print',
    title: { fr: 'Plan des salles', en: 'Floor plan' },
    paragraphs: {
      fr: [
        'SALLE I — 2006 · Les débuts du web participatif',
        'SALLE II — 2027 – 2045 · Mémoires imaginées (fiction)',
        'SALLE III — 2046 · Imaginer demain',
        'Les mémoires de 2006 à 2026 sont réelles. Celles de 2027 à 2045 sont des souvenirs inventés, présentés comme tels.',
      ],
      en: [
        'ROOM I — 2006 · The early participatory web',
        'ROOM II — 2027 – 2045 · Imagined memories (fiction)',
        'ROOM III — 2046 · Imagining tomorrow',
        'Memories from 2006 to 2026 are real. Those from 2027 to 2045 are invented memories, presented as such.',
      ],
    },
    clue: null,
  },
  'central-restorer': {
    style: 'handwritten',
    title: { fr: 'Note du restaurateur', en: 'Restorer’s note' },
    paragraphs: {
      fr: [
        'Les portes II et III se sont verrouillées toutes seules quand l’alarme a sonné. Chaînes, cadenas… on dirait un musée du XIXᵉ.',
        'Seule la salle 2006 est restée ouverte. Le vieux poste de l’archiviste fonctionne encore, je crois.',
        'Si quelqu’un trouve ce mot : commencez par là-bas.',
      ],
      en: [
        'Doors II and III locked themselves when the alarm went off. Chains, padlocks… like a 19th-century museum.',
        'Only room 2006 stayed open. The archivist’s old workstation still works, I think.',
        'If anyone finds this note: start there.',
      ],
    },
    signature: { fr: '— T.', en: '— T.' },
    clue: 'story-start-2006',
  },
  'desk-memo': {
    style: 'typed',
    placeholder: true,
    title: { fr: 'Note de service — mars 2006', en: 'Office memo — March 2006' },
    paragraphs: {
      fr: [
        'Objet : mise en ligne du site d’archives',
        'Le site des archives numériques est en ligne depuis lundi. Pensez à retirer les commentaires de développement du code source avant la visite du ministère !',
        'Les codes de restauration ne doivent JAMAIS être écrits dans le site. Rangez-les dans le classeur, tiroir de l’année en cours.',
      ],
      en: [
        'Subject: archive website launch',
        'The digital archive website has been online since Monday. Remember to remove development comments from the source code before the ministry visit!',
        'Restoration codes must NEVER be written in the website. Keep them in the filing cabinet, in the current year’s drawer.',
      ],
    },
    signature: { fr: '— Service informatique', en: '— IT department' },
    clue: 'demo-memo',
  },
  'monitor-sticky': {
    style: 'handwritten',
    placeholder: true,
    title: { fr: 'Post-it sur l’écran', en: 'Sticky note on the screen' },
    paragraphs: {
      fr: ['session : archiviste', 'mdp : memoire06', '(ne pas oublier de changer !!)'],
      en: ['session: archiviste', 'pwd: memoire06', '(remember to change it!!)'],
    },
    clue: 'demo-password',
  },
  'drawer-2006': {
    style: 'typed',
    placeholder: true,
    title: { fr: 'Fiche de restauration — 2006', en: 'Restoration sheet — 2006' },
    paragraphs: {
      fr: [
        'FICHE DE RESTAURATION (exemple de démonstration)',
        'Archive : site web 2006',
        'Code de restauration : MNEMO-2006',
        'À saisir dans la console de restauration du poste de l’archiviste.',
      ],
      en: [
        'RESTORATION SHEET (demonstration example)',
        'Archive: 2006 website',
        'Restoration code: MNEMO-2006',
        'Enter it in the restoration console on the archivist’s workstation.',
      ],
    },
    clue: 'demo-code',
  },
  'trash-note': {
    style: 'handwritten',
    title: { fr: 'Papier froissé', en: 'Crumpled paper' },
    paragraphs: {
      fr: [
        'Quelqu’un s’est connecté au serveur cette nuit. Adresse inconnue dans le journal d’accès.',
        'J’ai tout noté dans C:\\journaux. Je préviens la direction demain.',
      ],
      en: [
        'Someone logged into the server last night. Unknown address in the access log.',
        'I wrote everything down in C:\\journaux. I’ll warn management tomorrow.',
      ],
    },
    clue: 'example-forensics',
  },
  'cork-cipher': {
    style: 'handwritten',
    placeholder: true,
    title: { fr: 'Note épinglée', en: 'Pinned note' },
    paragraphs: {
      fr: ['PQHPR', '(décalage : voir le calendrier)'],
      en: ['PQHPR', '(shift: see the calendar)'],
    },
    clue: 'example-crypto',
  },
  'calendar-2006': {
    style: 'print',
    title: { fr: 'Calendrier — Mars 2006', en: 'Calendar — March 2006' },
    paragraphs: {
      fr: ['MARS 2006', 'Lun 13 : mise en ligne du site', 'Ven 3 entouré au stylo rouge : « +3 »', 'Mer 15 : visite du ministère'],
      en: ['MARCH 2006', 'Mon 13: website launch', 'Fri 3 circled in red: “+3”', 'Wed 15: ministry visit'],
    },
    clue: 'example-crypto-key',
  },
  'shelf-book': {
    style: 'print',
    title: { fr: 'Guide pratique de l’Internet (2006)', en: 'Practical Internet Guide (2006)' },
    paragraphs: {
      fr: [
        'Chapitre 7 — Comprendre une page web',
        'Chaque page est écrite en HTML. Votre navigateur peut vous montrer ce code : menu Affichage › Source.',
        'Les développeurs y laissent parfois des commentaires, entre <!-- et -->. Ils sont invisibles à l’écran… mais pas dans la source.',
      ],
      en: [
        'Chapter 7 — Understanding a web page',
        'Every page is written in HTML. Your browser can show you this code: View › Source.',
        'Developers sometimes leave comments there, between <!-- and -->. They are invisible on screen… but not in the source.',
      ],
    },
    clue: 'hint-view-source',
  },
};
