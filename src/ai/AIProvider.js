/**
 * Mnémo AI — provider abstraction.
 *
 *   LocalGuideProvider  deterministic museum guide (default, offline, FR/EN)
 *   RemoteProvider      real LLM through a backend route (host adapter or
 *                       same-origin endpoint). No API key ever reaches the
 *                       client: the backend owns the key, the system prompt
 *                       and rate limits.
 *   HybridProvider      remote when available, local fallback on error/timeout.
 *
 * Security / design rules
 *  - Providers only produce TEXT. They never change game state, never open
 *    doors, never grant keys or rewards. Progression is decided by
 *    deterministic game logic (Room2026Mission / ChallengeService).
 *  - Critical replies (the recognised command) are produced by the game, not
 *    by the provider, so they are identical with or without a real LLM.
 *  - Remote calls: one request per player message, 8 s timeout, short history,
 *    challenge context limited to non-secret state (no answer is sent).
 */

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w\s=+/?]/g, ' ').replace(/\s+/g, ' ').trim();

/** Deterministic guide. `ctx` = { lang, online, stage, hintLevel, payload } */
export class LocalGuideProvider {
  get name() { return 'local'; }

  async reply({ message, ctx }) {
    const fr = ctx.lang !== 'en';
    const m = norm(message);
    const L = (a, b) => (fr ? a : b);
    const has = (...words) => words.some((w) => m.includes(w));

    if (ctx.payload && message.replace(/\s/g, '') === ctx.payload) {
      return L('Ce texte ressemble à du Base64 (lettres, chiffres et un « = » final). Je ne peux pas exécuter une commande encodée : décodez-la d’abord, dans l’ordre inverse des transformations du programme.',
        'This text looks like Base64 (letters, digits and a trailing “=”). I can’t run an encoded command: decode it first, in the reverse order of the program’s transformations.');
    }
    if (/^[a-z]{4} [a-z]{3}$/.test(m) && m !== 'open map' && ctx.rot13Of && ctx.rot13Of(m) === 'open map') {
      return L('Presque ! Ce texte a encore subi ROT13. Appliquez ROT13 une seconde fois pour retrouver la commande.',
        'Almost! This text is still ROT13-encoded. Apply ROT13 once more to recover the command.');
    }
    if (has('bonjour', 'salut', 'hello', 'hi ', 'hey', 'coucou') || m === 'hi') {
      return L('Bonjour. Je suis Mnémo AI, l’assistant de recherche du laboratoire (2026). Je peux vous expliquer les fichiers de diagnostic, les encodages, ou l’histoire de l’IA. Que cherchez-vous ?',
        'Hello. I’m Mnémo AI, the lab’s research assistant (2026). I can explain the diagnostic files, encodings, or the history of AI. What are you looking for?');
    }
    if (has('indice', 'aide', 'help', 'hint', 'bloque', 'stuck', 'quoi faire', 'what now', 'what should')) {
      return this._hint(ctx, fr);
    }
    if (has('base64', 'base 64')) {
      return L('Base64 représente des données avec 64 caractères imprimables. C’est un encodage, pas un chiffrement : aucune clé n’est nécessaire pour le décoder. Le « = » final est un remplissage.',
        'Base64 represents data with 64 printable characters. It’s an encoding, not encryption: no key is needed to decode it. The trailing “=” is padding.');
    }
    if (has('rot13', 'rot 13', 'rot_13', 'cesar', 'caesar')) {
      return L('ROT13 décale chaque lettre de 13 rangs : A devient N, B devient O… Comme l’alphabet a 26 lettres, appliquer ROT13 deux fois redonne le texte d’origine. Ce n’est pas une protection sérieuse.',
        'ROT13 shifts each letter by 13: A becomes N, B becomes O… Since the alphabet has 26 letters, applying ROT13 twice gives back the original. It is not real protection.');
    }
    if (has('chiffr', 'encrypt', 'secur', 'secure', 'aes')) {
      return L('Base64 et ROT13 ne sont pas des méthodes de chiffrement sûres : ce sont des transformations réversibles, utiles ici pour apprendre. Pour protéger un secret, on utilise un chiffrement moderne avec une clé (AES, par exemple).',
        'Base64 and ROT13 are not secure encryption: they are reversible transformations, used here for learning. To protect a secret, modern encryption with a key is used (AES, for example).');
    }
    if (has('python', 'map_protocol', 'programme', 'program', 'script', 'code')) {
      return L('Le programme map_protocol.py applique d’abord ROT13 à la commande, puis encode le résultat en Base64. Pour revenir en arrière, il faut défaire ces étapes dans l’ordre inverse.',
        'The map_protocol.py program first applies ROT13 to the command, then encodes the result in Base64. To go back, undo these steps in reverse order.');
    }
    if (has('payload')) {
      return L('payload.txt contient la commande après les deux transformations. L’outil Archive Decoder, sur le bureau, permet d’appliquer les opérations inverses.',
        'payload.txt contains the command after both transformations. The Archive Decoder tool on the desktop lets you apply the inverse operations.');
    }
    if (has('porte', 'door', 'ouvre', 'open the', 'deverrouill', 'unlock', 'cle', 'key', 'recompense', 'reward', 'fragment')) {
      return L('Je ne peux ni ouvrir de porte ni donner de clé : les accès physiques sont validés par le terminal de restauration et les casiers de la salle. Je peux en revanche vous aider à comprendre ce qu’il faut y saisir.',
        'I can’t open doors or hand out keys: physical access is validated by the room’s restoration terminal and lockers. I can help you understand what to enter there, though.');
    }
    if (has('carte', 'map', 'cartograph')) {
      return L('Les cartes de mémoire ne sont pas accessibles depuis le menu principal. La commande d’accès a été encodée par l’ancien ingénieur : voyez Documents › Diagnostics.',
        'The memory maps aren’t reachable from the main menu. The access command was encoded by the former engineer: see Documents › Diagnostics.');
    }
    if (has('reseau', 'network', 'cable', 'ethernet', 'connexion', 'connection', 'internet')) {
      return ctx.online
        ? L('Le poste est connecté au réseau des archives (simulation). Tout est en ordre de ce côté.', 'The workstation is connected to the archive network (simulation). All good on that side.')
        : L('Le poste n’est pas connecté.', 'The workstation is not connected.');
    }
    if (has('transformer', 'attention')) {
      return L('En 2017, l’article « Attention Is All You Need » a présenté l’architecture Transformer. Elle est à la base de la plupart des grands modèles de langage.',
        'In 2017, the paper “Attention Is All You Need” introduced the Transformer architecture. It underpins most large language models.');
    }
    if (has('chatgpt', 'claude', 'gemini', 'llm', 'modele de langage', 'language model', 'ia ', ' ai', 'intelligence')) {
      return L('Entre 2022 et 2023, des assistants conversationnels comme ChatGPT, Claude et Gemini ont rendu l’IA générative accessible à tous. Ils reposent sur de grands modèles de langage. (Cités à titre historique — aucun partenariat.)',
        'Between 2022 and 2023, conversational assistants such as ChatGPT, Claude and Gemini made generative AI widely accessible. They rely on large language models. (Mentioned for historical context — no partnership.)');
    }
    if (has('qui es', 'who are', 'mnemo')) {
      return L('Je suis la version 2026 de Mnémo, installée dans ce laboratoire. Mon double du musée a perdu la mémoire ; moi, j’ai seulement perdu le réseau… jusqu’à votre arrivée.',
        'I’m the 2026 version of Mnémo, installed in this lab. My museum counterpart lost its memory; I only lost the network… until you arrived.');
    }
    return L('Je n’ai pas compris cette demande. Vous pouvez me demander un indice, m’interroger sur Base64, ROT13, le programme de diagnostic, ou me transmettre une commande.',
      'I didn’t understand that request. You can ask me for a hint, about Base64, ROT13, the diagnostic program, or send me a command.');
  }

  _hint(ctx, fr) {
    const H = ctx.hints || {};
    const pick = (k) => (H[k] ? (fr ? H[k].fr : H[k].en) : null);
    if (ctx.stage === 'files') return pick('files');
    if (ctx.stage === 'ai') return pick('ai');
    if (ctx.stage === 'terminal') return pick('terminal');
    const level = Math.min(4, ctx.onHint ? ctx.onHint() : (ctx.hintLevel || 1));
    return pick('decode' + level) || pick('decode1');
  }
}

/** Real LLM via the host backend. Never holds a secret; the server applies the system prompt. */
export class RemoteProvider {
  constructor({ adapter, endpoint, timeoutMs = 8000 }) {
    this.adapter = adapter; this.endpoint = endpoint; this.timeoutMs = timeoutMs;
  }

  get name() { return 'remote'; }
  get available() { return !!(this.adapter?.aiChat || this.endpoint); }

  async reply({ message, history, ctx }) {
    const body = {
      assistant: 'mnemo-ai-2026',
      lang: ctx.lang,
      message: String(message).slice(0, 500),
      history: (history || []).slice(-6).map((h) => ({ role: h.role, text: String(h.text).slice(0, 500) })),
      // Non-secret context only: the backend restricts the assistant to the museum and the challenge.
      context: { room: 'room-2026', stage: ctx.stage, online: ctx.online },
    };
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), this.timeoutMs);
    try {
      if (this.adapter?.aiChat) {
        const res = await Promise.race([
          this.adapter.aiChat(body, { signal: ctrl.signal }),
          new Promise((_, rej) => ctrl.signal.addEventListener('abort', () => rej(new Error('timeout')))),
        ]);
        if (!res || typeof res.text !== 'string') throw new Error('bad-response');
        return res.text.slice(0, 1200);
      }
      const r = await fetch(this.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(body), signal: ctrl.signal });
      if (!r.ok) throw new Error('http-' + r.status);
      const data = await r.json();
      if (typeof data.text !== 'string') throw new Error('bad-response');
      return data.text.slice(0, 1200);
    } finally { clearTimeout(timer); }
  }
}

export class HybridProvider {
  constructor(remote, local) { this.remote = remote; this.local = local; this.lastSource = 'local'; }
  get name() { return 'hybrid'; }
  async reply(args) {
    if (this.remote.available) {
      try { const text = await this.remote.reply(args); this.lastSource = 'remote'; return text; } catch (e) { console.warn('[mnemo-ai] remote failed, local fallback:', e.message); }
    }
    this.lastSource = 'local';
    return this.local.reply(args);
  }
}

export function createAIProvider(config = {}, adapter = null) {
  const local = new LocalGuideProvider();
  const ai = config.ai || {};
  if (ai.mode === 'local' && !adapter?.aiChat) return local;
  const remote = new RemoteProvider({ adapter, endpoint: ai.endpoint, timeoutMs: ai.timeoutMs || 8000 });
  return new HybridProvider(remote, local); // remote/hybrid both keep the local fallback
}

export { norm as normalizeMessage };
