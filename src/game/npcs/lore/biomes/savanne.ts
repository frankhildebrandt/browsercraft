import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Die Viehhüter teilten den Mittagsschatten einer Akazie nach Los. Wer draußen blieb, durfte abends zuerst ans Feuer.',
  ],
  book: {
    title: 'Das Los im Schatten',
    pages: [
      'An der Tränkepassage zog der jüngste Hüter dreimal das Sonnenlos. Als er sich hinlegte, stieg seine Herde ohne ihn zum Lager auf. Ein Mädchen bemerkte den leeren Platz.',
      'Im Akazienlager schnitten sie aus den Losstäbchen eine Sonnenuhr. Von da an wechselte der Wachdienst mit dem Schatten, und jedes Kind konnte sehen, wann es an der Reihe war.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-savanne-arcade',
      title: 'Das Los im Schatten · Tränkepassage am Rotufer',
      question: 'Wer bemerkte zuerst, dass der jüngste Hüter zurückblieb?' },
    { id: 'q101', after: 'q100', prefab: 'regional-savanne-camp',
      title: 'Das Los im Schatten · Akazienlager am Wildpfad',
      question: 'Warum haben die Hüter ihre Lose zerschnitten?' },
  ],
} satisfies BiomeHistory
