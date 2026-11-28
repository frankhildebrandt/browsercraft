import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Wenn der Fjord zufror, brachte der Fährmann seine Ruder zum Tischler. Im Winter zog er damit als Schlittenkufen die Post.',
  ],
  book: {
    title: 'Post über dünnem Eis',
    pages: [
      'In der Fjordküche wartete tagelang ein Brief auf die Überfahrt. Innen lag nur eine Zeichnung von zwei Händen. Der Fährmann kannte die kleinere.',
      'Am Kai schnallte er die Ruder unter seinen Schlitten und nahm den langen Weg am Ufer. Die Antwort bestand aus einem dritten Handabdruck, kaum größer als ein Muschelblatt.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-frostfjord-refuge',
      title: 'Post über dünnem Eis · Fjordküche im Windschatten',
      question: 'Warum wartete der Brief so lange in der Küche?' },
    { id: 'q101', after: 'q100', prefab: 'regional-frostfjord-waterfront',
      title: 'Post über dünnem Eis · Gletscherkai mit Bootsdach',
      question: 'Was brachte der Fährmann auf seiner Rückfahrt mit?' },
  ],
} satisfies BiomeHistory
