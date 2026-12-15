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
      'Die Kesselfrau führte die Karawane bis an eine weiße Wand am Rand der Senke. Dort sang sie die Strophe einmal, und die Wand sang sie nach. Die beiden Führer warteten, bis nichts mehr zu hören war. Dann gingen sie zum ersten Mal in dieselbe Richtung.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-gipsduenen-camp',
      title: 'Die fehlende Strophe · Weiße Leinwandstation',
      question: 'Warum kamen die beiden Führer beim gleichen Lied auf verschiedene Wege?' },
    { id: 'q101', after: 'q100', prefab: 'regional-gipsduenen-court',
      title: 'Die fehlende Strophe · Gipshof der Wanderdünen',
      question: 'Wer kann die verschwundene Pause noch vorsingen?' },
    { id: 'q102', after: 'q101', prefab: 'expedition-echo-wall',
      title: 'Die fehlende Strophe · Horchmauer am zweiten Ruf',
      question: 'Wer singt an der Horchmauer den zweiten Ruf?' },
  ],
} satisfies BiomeHistory
