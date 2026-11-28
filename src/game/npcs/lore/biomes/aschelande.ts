import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Im grauen Winter zeichnete meine Oma Fensterblumen in die Asche. Im Frühjahr säte sie genau dort Mohn.',
  ],
  book: {
    title: 'Saat unter Bims',
    pages: [
      'Im Schutzlager schlief Mara neben einem Beutel Mohn. Die Nachbarn wollten daraus Öl pressen. Sie gab ihnen die Hälfte und nähte den Rest in ihren Rocksaum.',
      'In der Ziegelei drückte sie Körner in den feuchten Lehm vor der Tür. Als die ersten roten Blüten kamen, fanden die verstreuten Familien sogar durch den Aschedunst zurück.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-aschelande-camp',
      title: 'Saat unter Bims · Schutzlager an der Bimswand',
      question: 'Wie viel Saat hat Mara im Lager behalten?' },
    { id: 'q101', after: 'q100', prefab: 'regional-aschelande-kiln',
      title: 'Saat unter Bims · Aschenziegelei mit Windfang',
      question: 'Woran fanden die Familien den Heimweg?' },
  ],
} satisfies BiomeHistory
