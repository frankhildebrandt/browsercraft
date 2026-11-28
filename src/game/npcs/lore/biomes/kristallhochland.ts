import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Die ersten Sammler wickelten ihre Kristalle in Schafwolle. Wer beim Heimweg klirrte, musste die nächste Runde zahlen.',
  ],
  book: {
    title: 'Was im Beutel klang',
    pages: [
      'Im Prismenhof lachten die Sammler über den Jungen, dessen Beutel bei jedem Schritt klirrte. Die Lehrmeisterin wog die Steine. Keiner hatte eine Schramme.',
      'Im Quarzgrathaus schüttete er einen Blechknopf aus der Wolle. Den hatte ihm seine kleine Schwester als Glücksbringer mitgegeben. Die Lehrmeisterin bezahlte die fällige Runde selbst.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-kristallhochland-court',
      title: 'Was im Beutel klang · Prismenhof am Kristallpfad',
      question: 'Wie konnte ein Beutel voller unbeschädigter Steine klirren?' },
    { id: 'q101', after: 'q100', prefab: 'regional-kristallhochland-refuge',
      title: 'Was im Beutel klang · Quarzgrathaus',
      question: 'Wem gehörte der kleine Glücksbringer?' },
  ],
} satisfies BiomeHistory
