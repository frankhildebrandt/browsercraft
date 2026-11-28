import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Unsere älteste Karte ist ein Lied. Auf Gipsdünen hält eine Fußspur kaum bis zur nächsten Strophe.',
  ],
  book: {
    title: 'Die fehlende Strophe',
    pages: [
      'In der Leinwandstation stritten zwei Führer, wie das Weglied weiterging. Wer die falsche Senke wählte, musste einen ganzen Tag ohne Wasser gehen.',
      'Im Gipshof sang die Frau, die dort die Kessel scheuerte, die fehlende Pause. Erst wenn der zweite Ruf verhallt war, sollte man abbiegen. Man bat sie, die nächste Karawane selbst zu führen.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-gipsduenen-camp',
      title: 'Die fehlende Strophe · Weiße Leinwandstation',
      question: 'Warum kamen die beiden Führer beim gleichen Lied auf verschiedene Wege?' },
    { id: 'q101', after: 'q100', prefab: 'regional-gipsduenen-court',
      title: 'Die fehlende Strophe · Gipshof der Wanderdünen',
      question: 'Wer kann die verschwundene Pause noch vorsingen?' },
  ],
} satisfies BiomeHistory
