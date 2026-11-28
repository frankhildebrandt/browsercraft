import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Nach dem großen Bruch kam der Töpfer mit rotem Staub im Haar heim. Von da an bekamen alle seine Krüge einen roten Rand.',
  ],
  book: {
    title: 'Der Rand des Kruges',
    pages: [
      'An der Signalstätte kehrte der Töpfer nach dem Bruch um. Der Staub war so dicht, dass er seine Tochter nur an ihrem Husten fand. Auf seinem Rücken trug er sie bis zur Schmelze.',
      'Dort wusch sie ihm den roten Staub aus dem Haar. Das Wasser färbte seinen hellen Ton. Der erste Krug mit rotem Rand blieb bei ihnen, selbst als Sammler viel Geld dafür boten.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-rotbruch-court',
      title: 'Der Rand des Kruges · Schwarze Signalstätte',
      question: 'Woran erkannte der Töpfer sein Kind im Staub?' },
    { id: 'q101', after: 'q100', prefab: 'regional-rotbruch-kiln',
      title: 'Der Rand des Kruges · Schlackenschmelze am Bruch',
      question: 'Woher kam die Farbe am Rand des ersten Kruges?' },
  ],
} satisfies BiomeHistory
