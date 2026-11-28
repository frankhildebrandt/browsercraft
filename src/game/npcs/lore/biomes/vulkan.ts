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
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-vulkan-court',
      title: 'Die Glocke aus Schlüsseln · Obsidianhof am Ascheweg',
      question: 'Warum gaben die Heimkehrer ihre Schlüssel her?' },
    { id: 'q101', after: 'q100', prefab: 'regional-vulkan-kiln',
      title: 'Die Glocke aus Schlüsseln · Glutwarte mit Doppelkamin',
      question: 'Wer antwortete auf den ersten klaren Schlag der Glocke?' },
  ],
} satisfies BiomeHistory
