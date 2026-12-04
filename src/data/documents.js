/**
 * Physical documents that can be inspected in the world (and in 2D mode).
 * Plain-text paragraphs only (rendered with textContent — never as HTML).
 *
 * style: 'handwritten' | 'typed' | 'print'
 * clue:  id recorded in the journal when read (null = flavour only)
 * prompt: optional custom interaction label ({ fr, en })
 * placeholder: true → content is provisional (shows an “Example” stamp)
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
  'wall-note': {
    style: 'handwritten',
    title: { fr: 'Note de l’archiviste', en: 'The archivist’s note' },
    prompt: { fr: 'Lire la note', en: 'Read the note' },
    paragraphs: {
      fr: [
        '14 mars 2006 — Note de l’archiviste',
        '« Quelqu’un a modifié nos archives numériques. Avant de quitter cette salle, j’ai laissé quelques informations sur mon ordinateur.',
        'Si vous souhaitez retrouver la clé, commencez par examiner mes fichiers personnels.',
        'Ne vous fiez pas uniquement à ce que vous voyez. »',
      ],
      en: [
        '14 March 2006 — The archivist’s note',
        '“Someone tampered with our digital archives. Before leaving this room, I left some information on my computer.',
        'If you want to find the key, start by looking through my personal files.',
        'Don’t trust only what you see.”',
      ],
    },
    clue: 'room2006-note',
  },
  'desk-memo': {
    style: 'typed',
    title: { fr: 'Note de service — mars 2006', en: 'Office memo — March 2006' },
    paragraphs: {
      fr: [
        'Objet : visite du ministère (mercredi 15 mars)',
        'Merci de laisser la salle informatique en ordre et le poste de l’archiviste allumé pour la démonstration du site des archives.',
        'Le casier sécurisé et son terminal de restauration ont été installés le 10 mars. Ne pas débrancher le câble.',
      ],
      en: [
        'Subject: ministry visit (Wednesday 15 March)',
        'Please keep the computer room tidy and leave the archivist’s workstation on for the archive website demonstration.',
        'The secure locker and its restoration terminal were installed on 10 March. Do not unplug the cable.',
      ],
    },
    signature: { fr: '— Service informatique', en: '— IT department' },
    clue: 'memo-visit',
  },
  'monitor-sticky': {
    style: 'handwritten',
    title: { fr: 'Post-it sur l’écran', en: 'Sticky note on the screen' },
    paragraphs: {
      fr: ['session : archiviste', 'mdp : memoire06', '(ne pas oublier de changer !!)'],
      en: ['session: archiviste', 'pwd: memoire06', '(remember to change it!!)'],
    },
    clue: 'pc-password',
  },
  'drawer-2006': {
    style: 'typed',
    title: { fr: 'Fiche d’inventaire — 2006', en: 'Inventory card — 2006' },
    paragraphs: {
      fr: [
        'FONDS 2006 — fiches papier',
        'Registres numérisés : 1998 à 2004 (voir site web, rubrique Archives).',
        'Originaux conservés au sous-sol, rayonnage C.',
      ],
      en: [
        '2006 COLLECTION — paper cards',
        'Digitised registers: 1998 to 2004 (see website, Archives section).',
        'Originals kept in the basement, shelf C.',
      ],
    },
    clue: null,
  },
  'trash-note': {
    style: 'handwritten',
    title: { fr: 'Papier froissé', en: 'Crumpled paper' },
    paragraphs: {
      fr: [
        'Quelqu’un s’est connecté au serveur cette nuit avec le compte admin.',
        'Il a modifié la page des archives. Je n’ai rien vu de changé à l’écran…',
      ],
      en: [
        'Someone logged into the server last night with the admin account.',
        'They modified the archives page. I couldn’t see anything different on screen…',
      ],
    },
    clue: 'trash-intrusion',
  },
  'cork-cipher': {
    style: 'handwritten',
    title: { fr: 'Note épinglée', en: 'Pinned note' },
    paragraphs: {
      fr: ['Webmaster : Karim', 'poste 214', '« tout est dans le code »'],
      en: ['Webmaster: Karim', 'ext. 214', '“it’s all in the code”'],
    },
    clue: null,
  },
  'calendar-2006': {
    style: 'print',
    title: { fr: 'Calendrier — Mars 2006', en: 'Calendar — March 2006' },
    paragraphs: {
      fr: ['MARS 2006', 'Ven 10 : installation du casier + terminal', 'Lun 13 : mise en ligne du site', 'Mar 14 : « archives modifiées ?? »', 'Mer 15 : visite du ministère'],
      en: ['MARCH 2006', 'Fri 10: locker + terminal installed', 'Mon 13: website launch', 'Tue 14: “archives modified??”', 'Wed 15: ministry visit'],
    },
    clue: null,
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
