import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Beim ersten Schnee banden wir blaue Wolle zwischen die Häuser. Selbst im weißen Sturm fand ich so zu meiner Schwester.',
  ],
  book: {
    title: 'Der blaue Faden',
    pages: [
      'Von der Polarsternwacht aus sah die Hebamme die Dächer unter Schnee verschwinden. Ein einziger blauer Faden bewegte sich noch. Sie tastete sich daran bis zu einem zugeschneiten Fenster.',
      'In der Tauwetterhütte half sie einem Kind auf die Welt. Im Frühjahr strickten die Nachbarn aus dem verbliebenen Faden eine Mütze. Als das Kind herauswuchs, bekam die nächste Familie sie.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-winterlande-lookout',
      title: 'Der blaue Faden · Polarsternwacht',
      question: 'Welcher Faden wies durch den Schnee zum Fenster?' },
    { id: 'q101', after: 'q100', prefab: 'regional-winterlande-refuge',
      title: 'Der blaue Faden · Tauwetterhütte',
      question: 'Warum hat die kleine Mütze einen dreifarbigen Saum?' },
  ],
} satisfies BiomeHistory
