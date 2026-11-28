import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'An der Klamm schickten sich Verliebte Lieder über das Wasser. Bei Gegenwind musste dieselbe Person beide Stimmen singen.',
  ],
  book: {
    title: 'Das Lied gegen den Wind',
    pages: [
      'Beim Hochweidehaus hörte die Sängerin tagelang nur das Echo ihrer eigenen Strophe. Sie glaubte, ihr Freund sei fortgezogen. Am siebten Abend sang sie seine Stimme gleich mit.',
      'Unten am Peerkai schrieb er beide Strophen ins Fahrtenbuch. Wegen des Windes hatte sie ihn nie hören können. Als er ihr das Buch brachte, stand unter jeder Strophe seine Antwort.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-windklamm-refuge',
      title: 'Das Lied gegen den Wind · Hochweidehaus über der Klamm',
      question: 'Warum sang die Frau auf der Hochweide beide Stimmen?' },
    { id: 'q101', after: 'q100', prefab: 'regional-windklamm-waterfront',
      title: 'Das Lied gegen den Wind · Peerkai der Windklamm',
      question: 'Welche Worte erreichten sie erst mit dem Fahrtenbuch?' },
  ],
} satisfies BiomeHistory
