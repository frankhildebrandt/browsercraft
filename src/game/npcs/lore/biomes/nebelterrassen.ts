import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Beim Mauern der Terrassen reichten die Leute Steine durch den Nebel. Manche kannten die Hand des Nachbarn besser als sein Gesicht.',
  ],
  book: {
    title: 'Die Hand im Nebel',
    pages: [
      'In der Regenherberge saßen zwei Nachbarn an getrennten Tischen. Seit einem Erbstreit hatten sie kein Wort gewechselt. Als die Stützmauer rutschte, liefen beide hinaus.',
      'Im Treppengarten reichten sie Steine von Hand zu Hand. Erst als der Nebel aufstieg, sah jeder, wem er den ganzen Morgen vertraut hatte. Abends genügte ihnen eine Bank.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-nebelterrassen-refuge',
      title: 'Die Hand im Nebel · Regenherberge am Saum',
      question: 'Warum aßen die Nachbarn an getrennten Tischen?' },
    { id: 'q101', after: 'q100', prefab: 'regional-nebelterrassen-terrace',
      title: 'Die Hand im Nebel · Nebelhänge mit Treppengarten',
      question: 'Woran erkannte mein Onkel im Nebel die andere Hand?' },
  ],
} satisfies BiomeHistory
