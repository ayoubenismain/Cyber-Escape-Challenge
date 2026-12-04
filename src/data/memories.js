/**
 * Memory recovery cinematics (MemoryRecoveryCinematic).
 *
 * The narrator is the main character, speaking in the first person (not
 * Mnémo). Each segment is spoken (Web Speech API) and subtitled; `plate`
 * names the memory card shown from that segment on.
 *
 * Plates are drawn procedurally (src/ui/memoryArt.js): no photographs or
 * logos are bundled with the project. AI assistants are named in plain text
 * for historical context only — no affiliation or sponsorship is implied.
 *
 * Facts on real plates (2006 → 2026) carry a `source`. The 2026 → 2046
 * memories are an imagined scenario and are always labelled as such.
 */

export const MEMORIES = {
  'memory-2006-2026': {
    id: 'memory-2006-2026',
    from: '2006', to: '2026',
    speculative: false,
    title: { fr: 'Souvenirs retrouvés — 2006 → 2026', en: 'Recovered memories — 2006 → 2026' },
    segments: [
      { plate: 'awaken', text: { fr: 'Enfin… je me souviens.', en: 'At last… I remember.' } },
      { plate: 'awaken', text: { fr: 'Vingt années de souvenirs viennent de me revenir.', en: 'Twenty years of memories have just come back to me.' } },
      { plate: 'crt2006', text: { fr: 'Je me souviens des ordinateurs de 2006, de leurs écrans imposants, de leurs systèmes rudimentaires comparés à ceux d’aujourd’hui.', en: 'I remember the computers of 2006, their bulky screens, their basic systems compared to today’s.' } },
      { plate: 'crt2006', text: { fr: 'Puis tout s’est accéléré.', en: 'Then everything sped up.' } },
      { plate: 'smartphone', text: { fr: 'Les smartphones ont transformé notre quotidien.', en: 'Smartphones transformed our daily lives.' } },
      { plate: 'web', text: { fr: 'Internet a rapproché les peuples.', en: 'The internet brought people closer together.' } },
      { plate: 'ai', text: { fr: 'L’intelligence artificielle a appris à comprendre nos questions, à générer du contenu et à nous accompagner dans nos recherches.', en: 'Artificial intelligence learned to understand our questions, to generate content and to help us in our research.' } },
      { plate: 'assistants', text: { fr: 'Des outils comme ChatGPT, Claude et Gemini ont ouvert de nouvelles possibilités.', en: 'Tools like ChatGPT, Claude and Gemini opened up new possibilities.' } },
      { plate: 'assistants', text: { fr: 'Mais notre histoire ne se résume pas à la technologie.', en: 'But our story is not just about technology.' } },
      { plate: 'medicine', text: { fr: 'La médecine a progressé grâce aux vaccins à ARN messager et aux nouvelles techniques d’édition génétique.', en: 'Medicine advanced thanks to messenger RNA vaccines and new gene-editing techniques.' } },
      { plate: 'blackhole', text: { fr: 'Des scientifiques du monde entier ont observé un trou noir…', en: 'Scientists from all over the world observed a black hole…' } },
      { plate: 'jwst', text: { fr: '… et exploré l’Univers avec le télescope James Webb.', en: '… and explored the Universe with the James Webb telescope.' } },
      { plate: 'climate', text: { fr: 'Face aux crises climatiques, sanitaires et sociales, des femmes et des hommes ont cherché de nouvelles solutions.', en: 'Facing climate, health and social crises, women and men looked for new solutions.' } },
      { plate: 'challenges', text: { fr: 'Tout n’était pas parfait. Nous avons connu des conflits, des crises et des épreuves.', en: 'Not everything was perfect. We went through conflicts, crises and hardships.' } },
      { plate: 'cooperation', text: { fr: 'Pourtant, nous avons continué à inventer, à apprendre et à coopérer.', en: 'Yet we kept inventing, learning and cooperating.' } },
      { plate: 'year2026', text: { fr: 'Nous sommes en 2026.', en: 'It is 2026.' } },
      { plate: 'year2026', text: { fr: 'Je me souviens maintenant de ce que nous avons accompli.', en: 'Now I remember what we achieved.' } },
      { plate: 'year2026', text: { fr: 'Mais il me reste encore vingt années à retrouver…', en: 'But I still have twenty more years to recover…' } },
    ],
  },

  'memory-2026-2046': {
    id: 'memory-2026-2046',
    from: '2026', to: '2046',
    speculative: true,
    title: { fr: 'Souvenirs du futur — 2026 → 2046', en: 'Memories of the future — 2026 → 2046' },
    label: { fr: 'Souvenirs du futur — scénario imaginé', en: 'Memories of the future — imagined scenario' },
    segments: [
      { plate: 'f-map', text: { fr: 'Cette carte… je la reconnais.', en: 'This map… I recognise it.' } },
      { plate: 'f-map', text: { fr: 'Ce ne sont pas seulement des chemins. Ce sont mes souvenirs.', en: 'These are not just paths. They are my memories.' } },
      { plate: 'f-map', text: { fr: 'Je me rappelle maintenant ce que j’ai aperçu au-delà de 2026.', en: 'Now I recall what I glimpsed beyond 2026.' } },
      { plate: 'f-research', text: { fr: 'J’ai vu des intelligences artificielles capables d’accompagner les chercheurs, les médecins, les enseignants et les inventeurs.', en: 'I saw artificial intelligences able to support researchers, doctors, teachers and inventors.' } },
      { plate: 'f-robots', text: { fr: 'J’ai vu des robots assister les êtres humains dans des missions dangereuses, dans les hôpitaux et dans la vie quotidienne.', en: 'I saw robots assisting people on dangerous missions, in hospitals and in everyday life.' } },
      { plate: 'f-medicine', text: { fr: 'J’ai aperçu une médecine plus personnalisée, capable de mieux anticiper certaines maladies et d’améliorer la qualité de vie.', en: 'I glimpsed a more personalised medicine, better able to anticipate some diseases and to improve quality of life.' } },
      { plate: 'f-city', text: { fr: 'Des villes transformées, des bâtiments plus intelligents, des énergies plus propres et de nouvelles manières de protéger notre planète.', en: 'Transformed cities, smarter buildings, cleaner energy and new ways to protect our planet.' } },
      { plate: 'f-team', text: { fr: 'J’ai vu des équipes travailler ensemble, au-delà des frontières, pour résoudre des problèmes que nous pensions impossibles.', en: 'I saw teams working together, across borders, to solve problems we thought impossible.' } },
      { plate: 'f-interface', text: { fr: 'Même nos ordinateurs avaient changé. Ils n’étaient plus de simples machines posées sur un bureau.', en: 'Even our computers had changed. They were no longer simple machines sitting on a desk.' } },
      { plate: 'f-interface', text: { fr: 'Ils étaient devenus de véritables interfaces entre notre imagination et le monde qui nous entoure.', en: 'They had become true interfaces between our imagination and the world around us.' } },
      { plate: 'f-space', text: { fr: 'Ce futur n’était pas parfait. Mais il témoignait de ce que l’humanité pouvait accomplir en choisissant de construire ensemble.', en: 'This future was not perfect. But it showed what humanity could achieve by choosing to build together.' } },
      { plate: 'year2046', text: { fr: '2046…', en: '2046…' } },
      { plate: 'year2046', text: { fr: 'Je me souviens enfin.', en: 'At last, I remember.' } },
      { plate: 'year2046', text: { fr: 'Et pourtant, quelque chose me trouble.', en: 'And yet, something troubles me.' } },
      { plate: 'f-blank', text: { fr: 'Ce futur n’est pas encore écrit.', en: 'This future is not written yet.' } },
      { plate: 'f-blank', text: { fr: 'Il dépend de nous.', en: 'It depends on us.' } },
      { plate: 'f-blank', text: { fr: 'Il dépend de ce que nous déciderons de construire aujourd’hui.', en: 'It depends on what we decide to build today.' } },
    ],
  },
};

/**
 * Memory cards. `year` and a short caption only — the narration carries the
 * story, the cards support it. `source` = where the fact can be checked.
 */
export const PLATES = {
  awaken: { art: 'awaken', year: '', caption: { fr: '', en: '' } },
  crt2006: { art: 'crt', year: '2006', caption: { fr: 'Écrans cathodiques, unités centrales beiges', en: 'CRT screens, beige towers' }, source: 'Musée — Salle I' },
  smartphone: { art: 'smartphone', year: '2007', caption: { fr: 'Le smartphone tactile se généralise', en: 'The touchscreen smartphone spreads' }, source: 'Apple, présentation de l’iPhone, 9 janv. 2007' },
  web: { art: 'web', year: '2010 – 2020', caption: { fr: 'Plus de la moitié de l’humanité en ligne (2019)', en: 'Over half of humanity online (2019)' }, source: 'UIT (ITU), Measuring digital development 2019' },
  ai: { art: 'ai', year: '2012 – 2017', caption: { fr: 'Apprentissage profond (AlexNet, 2012) · Transformer (2017)', en: 'Deep learning (AlexNet, 2012) · Transformer (2017)' }, source: 'Krizhevsky et al., 2012 ; Vaswani et al., 2017' },
  assistants: { art: 'assistants', year: '2022 – 2023', caption: { fr: 'ChatGPT (nov. 2022) · Claude (mars 2023) · Gemini (déc. 2023)', en: 'ChatGPT (Nov 2022) · Claude (Mar 2023) · Gemini (Dec 2023)' }, source: 'Annonces publiques d’OpenAI, Anthropic, Google — cités à titre historique, sans partenariat' },
  medicine: { art: 'dna', year: '2012 – 2020', caption: { fr: 'CRISPR-Cas9 (2012, Nobel 2020) · vaccins à ARNm (2020, Nobel 2023)', en: 'CRISPR-Cas9 (2012, Nobel 2020) · mRNA vaccines (2020, Nobel 2023)' }, source: 'Prix Nobel de chimie 2020 ; Prix Nobel de médecine 2023' },
  blackhole: { art: 'blackhole', year: '2019', caption: { fr: 'Première image d’un trou noir (M87*)', en: 'First image of a black hole (M87*)' }, source: 'Event Horizon Telescope Collaboration, 10 avril 2019' },
  jwst: { art: 'jwst', year: '2021 – 2022', caption: { fr: 'Télescope James Webb : lancé en déc. 2021, premières images en juil. 2022', en: 'James Webb telescope: launched Dec 2021, first images Jul 2022' }, source: 'NASA / ESA / CSA' },
  climate: { art: 'solar', year: '2015 – 2020', caption: { fr: 'Accord de Paris (2015) · coût du solaire photovoltaïque −85 % (2010 – 2020)', en: 'Paris Agreement (2015) · solar PV cost −85% (2010 – 2020)' }, source: 'CCNUCC ; IRENA, Renewable Power Generation Costs 2020' },
  challenges: { art: 'challenges', year: '2006 – 2026', caption: { fr: 'Crises financière, sanitaire, climatique ; conflits', en: 'Financial, health and climate crises; conflicts' }, source: '' },
  cooperation: { art: 'cooperation', year: '2006 – 2026', caption: { fr: 'Science ouverte, coopération internationale, accessibilité', en: 'Open science, international cooperation, accessibility' }, source: '' },
  year2026: { art: 'year', year: '2026', caption: { fr: '', en: '' } },
  // ---- imagined (2026 → 2046)
  'f-map': { art: 'f-map', year: '', caption: { fr: '', en: '' } },
  'f-research': { art: 'f-research', year: '2030 ?', caption: { fr: 'Recherche assistée par l’IA', en: 'AI-assisted research' } },
  'f-robots': { art: 'f-robots', year: '2035 ?', caption: { fr: 'Robots d’assistance', en: 'Assistive robots' } },
  'f-medicine': { art: 'f-medicine', year: '2038 ?', caption: { fr: 'Médecine personnalisée', en: 'Personalised medicine' } },
  'f-city': { art: 'f-city', year: '2040 ?', caption: { fr: 'Villes et énergies propres', en: 'Cities and clean energy' } },
  'f-team': { art: 'f-team', year: '2042 ?', caption: { fr: 'Coopération sans frontières', en: 'Cooperation without borders' } },
  'f-interface': { art: 'f-interface', year: '2044 ?', caption: { fr: 'Interfaces homme-machine', en: 'Human-machine interfaces' } },
  'f-space': { art: 'f-space', year: '2045 ?', caption: { fr: 'Exploration spatiale', en: 'Space exploration' } },
  year2046: { art: 'year', year: '2046', caption: { fr: '', en: '' } },
  'f-blank': { art: 'f-blank', year: '', caption: { fr: '', en: '' } },
};

/** Speech rate & timing for the fallback (timed subtitles). */
export const NARRATION_TIMING = { rate: 0.92, charsPerSecond: 13.5, minSegment: 1.8, gap: 0.35 };
