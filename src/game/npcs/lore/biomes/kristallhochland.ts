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
      'Als der Junge ausgelernt hatte, hängte er im Glashaus keinen Kristall an seinen Wollfaden, sondern den Knopf. Die Lehrmeisterin ließ es gelten. Seither hört man unter der Kuppel genau einen Ton, und nur bei Wind.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-kristallhochland-court',
      title: 'Was im Beutel klang · Prismenhof am Kristallpfad',
      question: 'Wie konnte ein Beutel voller unbeschädigter Steine klirren?' },
    { id: 'q101', after: 'q100', prefab: 'regional-kristallhochland-refuge',
      title: 'Was im Beutel klang · Quarzgrathaus',
      question: 'Wem gehörte der kleine Glücksbringer?' },
    { id: 'q102', after: 'q101', prefab: 'expedition-glass-bud',
      title: 'Was im Beutel klang · Glashaus der stillen Steine',
      question: 'Was hängt in der Kuppel zwischen den Kristallen und klingt bei Wind?' },
  ],
} satisfies BiomeHistory
