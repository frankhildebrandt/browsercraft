import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Nach dem Aschenjahr brachten die Heimkehrer ihre Türschlüssel zum Schmied. Er goss daraus die erste Dorfglocke.',
  ],
  book: {
    title: 'Die Glocke aus Schlüsseln',
    pages: [
      'Im Obsidianhof fanden die Heimkehrer nur die Schlösser ihrer Häuser wieder. Eine Frau warf ihren Schlüssel in den Schmelztiegel. Einer nach dem anderen legte seinen dazu.',
      'An der Glutwarte kühlte eine Glocke aus. Beim ersten Schlag kamen Menschen aus den Aschefeldern, die einander längst für verloren gehalten hatten. Der Gießer ließ am Rand einen Schlüsselbart stehen.',
      'Die Glocke brauchte einen Turm. Im alten Dorf stand noch einer, bis zur halben Höhe im erstarrten Strom. Die Tür lag unter dem Stein. Also rollten die Heimkehrer die Glocke über die Lava und hoben sie durch das Schallfenster hinein. Wer läuten will, steigt bis heute durchs Fenster.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-vulkan-court',
      title: 'Die Glocke aus Schlüsseln · Obsidianhof am Ascheweg',
      question: 'Warum gaben die Heimkehrer ihre Schlüssel her?' },
    { id: 'q101', after: 'q100', prefab: 'regional-vulkan-kiln',
      title: 'Die Glocke aus Schlüsseln · Glutwarte mit Doppelkamin',
      question: 'Wer antwortete auf den ersten klaren Schlag der Glocke?' },
    { id: 'q102', after: 'q101', prefab: 'expedition-lava-belfry',
      title: 'Die Glocke aus Schlüsseln · Glockenturm im Lavastrom',
      question: 'Auf welchem Weg kam die Glocke in den Turm?' },
  ],
} satisfies BiomeHistory
