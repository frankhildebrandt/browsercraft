import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Die Gratläufer trugen ihre Brote unter dem Hemd. Wer beim Teilen knackende Kruste hörte, hatte den Mantel zu spät geschlossen.',
  ],
  book: {
    title: 'Brot für den Rückweg',
    pages: [
      'Vom Hangdeck sah die Wetterhüterin einen Träger in die falsche Rinne steigen. Sie nahm ihr letztes warmes Brot und lief ihm entgegen. Von oben hörte sie bereits den Schnee rutschen.',
      'In der Passhütte brachen sie das Brot. Eine Seite war hart gefroren, die andere weich, wo es an ihrer Brust gelegen hatte. Der Träger schnitzte diesen halben Laib später ins Türholz.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-reifgrat-lookout',
      title: 'Brot für den Rückweg · Hangdeck der Wetterkundler',
      question: 'Warum nahm die Wetterhüterin ausgerechnet Brot mit auf den Grat?' },
    { id: 'q101', after: 'q100', prefab: 'regional-reifgrat-refuge',
      title: 'Brot für den Rückweg · Schneepasshütte am Reifgrat',
      question: 'Was bedeutet der halbe Laib im Holz der Hütte?' },
  ],
} satisfies BiomeHistory
