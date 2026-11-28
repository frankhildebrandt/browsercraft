import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Meine Tante erbte einen Krug Sand. Ganz unten lag die Wegbeschreibung zum Brunnen, eingeritzt in den Ton.',
  ],
  book: {
    title: 'Der Grund des Kruges',
    pages: [
      'Am Karawanentor versteigerte man das Erbe der Wasserhüterin. Die Nichte nahm als Letzte einen unscheinbaren Krug voll Sand. Sie schüttete ihn erst im Schatten aus, wie die Tante es sie gelehrt hatte.',
      'Im Lager rieb sie Ruß über den Boden des Kruges. In den Ritzungen erschien der Weg zum verschütteten Brunnen. Sie zeichnete ihn auf die Innenseite des Zeltes, wo auch der ärmste Gast ihn lesen konnte.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-wueste-arcade',
      title: 'Der Grund des Kruges · Karawanentor am Sandmeer',
      question: 'Weshalb durfte niemand den Krug der Tante ausspülen?' },
    { id: 'q101', after: 'q100', prefab: 'regional-wueste-camp',
      title: 'Der Grund des Kruges · Schattenlager der Dünen',
      question: 'Wie machte ihre Nichte die alte Karte wieder lesbar?' },
  ],
} satisfies BiomeHistory
