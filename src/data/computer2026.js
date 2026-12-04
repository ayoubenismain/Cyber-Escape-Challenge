/**
 * Content of the fictional 2026 research workstation ("Horizon 26" — an
 * original, fictional OS; no proprietary assets or trademarks).
 *
 * Everything runs inside the game: the "network", the files, the Python
 * program and the terminal are simulations. Nothing here executes code or
 * touches the real system / network.
 *
 * The encoded payload is generated from the challenge command
 * (challenges/definitions.js → room2026-command.content.flag), never typed by hand:
 *   payload = base64( rot13( command ) )
 */

export function rot13(s) {
  return s.replace(/[a-z]/gi, (c) => {
    const b = c <= 'Z' ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - b + 13) % 26) + b);
  });
}

export const b64encode = (s) => btoa(unescape(encodeURIComponent(s)));
export function b64decode(s) {
  const clean = s.trim().replace(/\s+/g, '');
  if (!clean || /[^A-Za-z0-9+/=]/.test(clean) || clean.length % 4 === 1) throw new Error('invalid');
  return decodeURIComponent(escape(atob(clean)));
}

/** Python program left by the former engineer (read-only exhibit, never executed). */
const MAP_PROTOCOL_PY = `# map_protocol.py — outil de diagnostic (laboratoire IA, 2026)
# Auteur : ancien ingénieur réseau
#
# Transforme une commande avant de l'envoyer à l'assistant.
# ATTENTION : ce n'est PAS du chiffrement — juste un encodage réversible.

import base64
import codecs

def encode_command(command):
    rotated = codecs.encode(command, "rot_13")
    encoded = base64.b64encode(
        rotated.encode("utf-8")
    )
    return encoded.decode("utf-8")

if __name__ == "__main__":
    import sys
    print(encode_command(sys.argv[1]))
`;

export function buildComputer2026(command) {
  const payload = b64encode(rot13(command));
  return {
    id: 'pc-2026',
    osName: 'Horizon 26',
    edition: { fr: 'Station de recherche', en: 'Research station' },
    user: 'chercheur',
    login: { required: false },
    date: '2026-03-14T10:24:00',
    homepage: 'http://intranet.musee/',
    shell: 'unix',
    payload,
    desktop: [
      { id: 'files', app: 'explorer', args: { path: 'C:/Documents' }, label: { fr: 'Fichiers', en: 'Files' }, icon: 'folder' },
      { id: 'mnemoai', app: 'mnemoai', label: { fr: 'Mnémo AI', en: 'Mnémo AI' }, icon: 'ai' },
      { id: 'decoder', app: 'decoder', label: { fr: 'Archive Decoder', en: 'Archive Decoder' }, icon: 'decoder' },
      { id: 'browser', app: 'browser', label: { fr: 'Navigateur', en: 'Browser' }, icon: 'browser' },
      { id: 'terminal', app: 'terminal', label: { fr: 'Terminal', en: 'Terminal' }, icon: 'terminal' },
      { id: 'editor', app: 'notepad', label: { fr: 'Éditeur de texte', en: 'Text editor' }, icon: 'notepad' },
      { id: 'archives', app: 'archives', label: { fr: 'Archives 2006–2026', en: 'Archives 2006–2026' }, icon: 'archive' },
      { id: 'network', app: 'netstatus', label: { fr: 'Réseau', en: 'Network' }, icon: 'network' },
    ],
    fs: {
      type: 'dir',
      children: {
        Documents: {
          type: 'dir',
          children: {
            Diagnostics: {
              type: 'dir',
              children: {
                'README.txt': {
                  type: 'file', kind: 'text', modified: '2026-03-12 18:02', clue: 'pc26:readme', content:
`DIAGNOSTICS — Laboratoire IA (2026)

La commande qui ouvre l'accès aux cartes de mémoire n'est pas stockée en clair.
Avant d'être transmise à l'assistant, elle a été transformée par DEUX méthodes
réversibles, l'une après l'autre (voir map_protocol.py).

Le résultat de ces transformations est enregistré dans payload.txt.

Pour retrouver la commande d'origine, il faut comprendre l'ordre des opérations
du programme, puis les inverser. L'outil « Archive Decoder » est installé sur
le bureau.

Rappel : un encodage n'est pas un chiffrement. N'importe qui peut l'inverser.

— L'équipe réseau`,
                },
                'map_protocol.py': { type: 'file', kind: 'text', modified: '2026-03-12 17:48', clue: 'pc26:python', content: MAP_PROTOCOL_PY },
                'payload.txt': { type: 'file', kind: 'text', modified: '2026-03-12 17:49', clue: 'pc26:payload', content: payload },
                'network.log': {
                  type: 'file', kind: 'text', modified: '2026-03-14 03:12', content:
`2026-03-14 03:02:11  eth0      lien actif (1 Gbit/s) — routeur archives-gw
2026-03-14 03:02:12  dhcp      bail obtenu 10.26.0.42/24
2026-03-14 03:10:58  mnemo-ai  session ouverte (assistant de recherche)
2026-03-14 03:11:40  mnemo-ai  commande reçue (encodée) — refusée : format non lisible
2026-03-14 03:12:07  eth0      LIEN PERDU — câble débranché
2026-03-14 03:12:07  mnemo-ai  connexion interrompue
2026-03-14 03:12:09  système   AVERTISSEMENT : aucune connexion au réseau des archives`,
                },
              },
            },
            Recherche: {
              type: 'dir',
              children: {
                'notes_reunion.txt': { type: 'file', kind: 'text', modified: '2026-03-10 09:15', content: 'Réunion du lundi :\n- démonstration de Mnémo AI au public le 15/03\n- la carte des souvenirs reste protégée (commande + autorisation physique)\n- penser à rebrancher le poste après la maintenance réseau !' },
                'transformer_resume.txt': { type: 'file', kind: 'text', modified: '2026-02-02 14:40', content: 'Résumé : l’architecture Transformer (2017) repose sur un mécanisme d’« attention » qui pondère l’importance de chaque mot par rapport aux autres. Elle est à la base des grands modèles de langage.' },
              },
            },
          },
        },
      },
    },
    sites: {
      'http://intranet.musee/': {
        title: 'Intranet — Musée des Souvenirs du Futur',
        html: (ctx) => (ctx.online?.() ? `
<div class="site26">
  <header><b>Intranet du musée</b><nav>Accueil · <a data-href="http://intranet.musee/wiki/encodages" href="#">Wiki : encodages</a> · <a data-href="http://intranet.musee/ia" href="#">Mnémo AI</a></nav></header>
  <h1>Laboratoire de recherche en IA — 2026</h1>
  <p>Bienvenue sur le réseau interne des archives. Les cartes de mémoire sont accessibles uniquement via Mnémo AI, puis validées sur le terminal physique de la salle.</p>
  <ul><li>Maintenance réseau : terminée le 14/03 (pensez à rebrancher les postes).</li><li>Nouvelle page du wiki : « Encoder n’est pas chiffrer ».</li></ul>
</div>` : OFFLINE),
      },
      'http://intranet.musee/wiki/encodages': {
        title: 'Wiki — Encoder n’est pas chiffrer',
        html: (ctx) => (ctx.online?.() ? `
<div class="site26">
  <header><b>Wiki interne</b><nav><a data-href="http://intranet.musee/" href="#">Accueil</a></nav></header>
  <h1>Encoder n’est pas chiffrer</h1>
  <h2>Base64</h2><p>Base64 représente des octets avec 64 caractères imprimables (A–Z, a–z, 0–9, +, /). Le signe « = » sert de remplissage à la fin. C’est un <em>encodage</em> : aucune clé, il suffit de le décoder.</p>
  <h2>ROT13</h2><p>ROT13 décale chaque lettre de 13 positions dans l’alphabet (A↔N, B↔O…). Appliqué deux fois, il redonne le texte d’origine. Ce n’est pas une protection : c’est un jeu de lettres.</p>
  <h2>Inverser une chaîne de transformations</h2><p>Si un texte a subi A puis B, on le retrouve en annulant B d’abord, puis A — comme on enlève ses chaussures avant ses chaussettes.</p>
  <p class="muted">Pour protéger réellement une information, on utilise un chiffrement moderne avec une clé secrète (par exemple AES) — jamais Base64 ni ROT13.</p>
</div>` : OFFLINE),
      },
      'http://intranet.musee/ia': {
        title: 'Mnémo AI — statut',
        html: (ctx) => (ctx.online?.() ? `
<div class="site26">
  <header><b>Mnémo AI</b><nav><a data-href="http://intranet.musee/" href="#">Accueil</a></nav></header>
  <h1>Assistant de recherche Mnémo AI</h1>
  <p>Statut : <b>en ligne</b>. Ouvrez l’application « Mnémo AI » sur le bureau pour converser.</p>
  <p class="muted">Mnémo AI explique et guide ; il ne peut ni ouvrir de porte, ni accorder de récompense. Les autorisations sont validées par les terminaux physiques.</p>
</div>` : OFFLINE),
      },
    },
  };
}

const OFFLINE = `
<div class="site26 offline">
  <h1>Aucune connexion au réseau des archives.</h1>
  <p>Le poste n’est pas relié au réseau interne. Vérifiez le câble Ethernet.</p>
  <p class="muted">ERR_NETWORK_DISCONNECTED (simulation)</p>
</div>`;
