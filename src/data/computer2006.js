/**
 * Content of the fictional 2006 workstation ("Horizon XP" — an original,
 * fictional OS inspired by mid-2000s desktops; no proprietary assets).
 *
 * Everything here is mock content. Challenge material is marked PLACEHOLDER.
 * File system nodes: { type: 'dir', children } | { type: 'file', content, size, modified, hidden, kind }
 */
export const COMPUTER_2006 = {
  id: 'pc-2006',
  osName: 'Horizon XP',
  edition: { fr: 'Édition Familiale', en: 'Home Edition' },
  user: 'archiviste',
  // Placeholder login gate demonstrating a physical → digital clue (sticky note).
  login: { required: true, password: 'memoire06', hint: { fr: 'Indice : regardez autour de l’écran.', en: 'Hint: look around the screen.' } },
  date: '2006-03-14T16:42:00',
  homepage: 'http://www.musee-memoire.fr/',
  desktop: [
    { id: 'mycomputer', app: 'explorer', args: { path: 'C:/' }, label: { fr: 'Poste de travail', en: 'My Computer' }, icon: 'computer' },
    { id: 'mydocs', app: 'explorer', args: { path: 'C:/Documents/archiviste' }, label: { fr: 'Mes documents', en: 'My Documents' }, icon: 'folder' },
    { id: 'browser', app: 'browser', label: { fr: 'Navigateur Horizon', en: 'Horizon Browser' }, icon: 'browser' },
    { id: 'notepad', app: 'notepad', label: { fr: 'Bloc-notes', en: 'Notepad' }, icon: 'notepad' },
    { id: 'terminal', app: 'terminal', label: { fr: 'Invite de commandes', en: 'Command prompt' }, icon: 'terminal' },
    { id: 'restore', app: 'restore', label: { fr: 'Restauration Mnémo', en: 'Mnémo Restore' }, icon: 'restore' },
    { id: 'trash', app: 'explorer', args: { path: 'C:/Corbeille' }, label: { fr: 'Corbeille', en: 'Recycle Bin' }, icon: 'trash' },
  ],
  fs: {
    type: 'dir',
    children: {
      Documents: {
        type: 'dir',
        children: {
          archiviste: {
            type: 'dir',
            children: {
              'rapport_mars_2006.txt': {
                type: 'file', kind: 'text', modified: '2006-03-13 18:02', content:
`Rapport d'activité — mars 2006

- Numérisation des registres 1998-2004 : terminée.
- Site web des archives : en ligne depuis le 13/03.
- Reste à faire : nettoyer le code source avant la visite du 15/03.`,
              },
              'liste_courses.txt': { type: 'file', kind: 'text', modified: '2006-03-10 12:15', content: 'café\npiles AA\ndisquettes x10\nCD-R 700 Mo' },
              Photos: {
                type: 'dir',
                children: {
                  'inauguration.bmp': { type: 'file', kind: 'image', modified: '2006-02-02 10:20', image: 'inauguration' },
                  'salle_serveur.bmp': { type: 'file', kind: 'image', modified: '2006-02-02 10:24', image: 'serveur' },
                },
              },
              '~restauration.tmp': {
                type: 'file', kind: 'text', hidden: true, modified: '2006-03-14 16:40',
                content: '[PLACEHOLDER — exemple de fichier caché pour une future énigme de forensique]\nsauvegarde incomplète…',
              },
            },
          },
        },
      },
      journaux: {
        type: 'dir',
        children: {
          'acces_serveur.log': {
            type: 'file', kind: 'text', modified: '2006-03-14 03:15', content:
`[PLACEHOLDER — exemple de journal pour une future énigme de forensique]
2006-03-13 22:01:12  192.168.0.12  archiviste  CONNEXION OK
2006-03-13 22:47:55  192.168.0.12  archiviste  DECONNEXION
2006-03-14 03:12:08  10.66.6.13    admin       CONNEXION OK   <-- ??
2006-03-14 03:12:41  10.66.6.13    admin       SUPPRESSION /archives/2006/*
2006-03-14 03:13:02  10.66.6.13    admin       DECONNEXION`,
          },
        },
      },
      Programmes: {
        type: 'dir',
        children: {
          Horizon: { type: 'dir', children: { 'navigateur.exe': { type: 'file', kind: 'binary', modified: '2005-11-20 09:00', content: 'MZ…' } } },
        },
      },
      Systeme: {
        type: 'dir',
        children: {
          'boot.ini': { type: 'file', kind: 'text', modified: '2005-11-20 09:00', content: '[boot loader]\ntimeout=30\ndefault=horizon\n[operating systems]\nhorizon="Horizon XP Édition Familiale" /fastdetect' },
        },
      },
      Corbeille: {
        type: 'dir',
        children: {
          'ancien_site_brouillon.txt': { type: 'file', kind: 'text', modified: '2006-03-01 11:11', content: 'TODO :\n- page archives\n- formulaire contact\n- retirer le commentaire sur le classeur (!!)' },
        },
      },
    },
  },
  /** Simulated websites — trusted, authored content rendered inside the virtual browser. */
  sites: {
    'http://www.musee-memoire.fr/': {
      title: 'Musée des Souvenirs — Accueil',
      html: `
<div class="site site-museum">
  <div class="site-banner"><span class="site-logo">⌛</span><div><h1>Musée des Souvenirs</h1><p>Archives numériques — depuis 2006</p></div></div>
  <div class="site-nav"><a data-href="http://www.musee-memoire.fr/">Accueil</a> | <a data-href="http://www.musee-memoire.fr/archives.html">Archives</a> | <a data-href="http://www.musee-memoire.fr/contact.html">Contact</a> | <a data-href="http://forum.web2006.net/">Forum</a></div>
  <div class="site-body">
    <h2>Bienvenue !</h2>
    <p>Notre musée met en ligne ses <b>archives numériques</b>. Bonne visite sur le Web 2.0 !</p>
    <p class="site-news"><b>14/03/2006</b> — Nouvelle rubrique : <a data-href="http://www.musee-memoire.fr/archives.html">archives 2006</a>.</p>
    <p class="site-counter">Vous êtes le visiteur n° <span class="digits">004217</span></p>
  </div>
  <div class="site-foot">© 2006 Musée des Souvenirs — Optimisé pour une résolution 1024×768</div>
</div>`,
    },
    'http://www.musee-memoire.fr/archives.html': {
      title: 'Archives 2006',
      placeholder: true,
      html: `
<div class="site site-museum">
  <div class="site-banner"><span class="site-logo">⌛</span><div><h1>Archives 2006</h1><p>Fonds numérisés</p></div></div>
  <div class="site-nav"><a data-href="http://www.musee-memoire.fr/">Accueil</a> | <a data-href="http://www.musee-memoire.fr/archives.html">Archives</a></div>
  <div class="site-body">
    <h2>Fonds 2006</h2>
    <p class="corrupt">Ar░hive ▒orrompue — d▓nnées i█accessibles. Code de restaur▒tion requis.</p>
    <!-- [PLACEHOLDER DEMO] note dev : le code de restauration est rangé dans le classeur métallique, tiroir 2006. A RETIRER AVANT LA VISITE !! -->
    <p>Utilisez la console <i>Restauration Mnémo</i> du poste pour réparer cette archive.</p>
  </div>
  <div class="site-foot">© 2006 Musée des Souvenirs</div>
</div>`,
    },
    'http://www.musee-memoire.fr/contact.html': {
      title: 'Contact',
      html: `
<div class="site site-museum">
  <div class="site-banner"><span class="site-logo">⌛</span><div><h1>Contact</h1></div></div>
  <div class="site-body"><p>Écrivez-nous ! Le formulaire sera bientôt disponible.</p><p><i>(page en construction)</i> 🚧</p></div>
</div>`,
    },
    'http://forum.web2006.net/': {
      title: 'Forum Web2006 — Accueil',
      html: `
<div class="site site-forum">
  <h1>Forum Web2006</h1>
  <table class="forum"><tr><th>Sujet</th><th>Réponses</th><th>Dernier message</th></tr>
  <tr><td>Quel navigateur utilisez-vous ?</td><td>128</td><td>14/03/2006</td></tr>
  <tr><td>Mon blog a 10 visiteurs par jour !!!</td><td>12</td><td>13/03/2006</td></tr>
  <tr><td>[Aide] comment afficher la source d'une page ?</td><td>3</td><td>12/03/2006</td></tr>
  <tr><td>Clé USB 1 Go : ça vaut le coup ?</td><td>47</td><td>11/03/2006</td></tr></table>
  <p class="forum-post"><b>Réponse de webmaster_06 :</b> Menu <i>Affichage › Source</i>, ou le bouton <i>&lt;/&gt;</i> de la barre d'outils.</p>
</div>`,
    },
  },
};
