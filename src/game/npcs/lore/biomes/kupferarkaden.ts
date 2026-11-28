import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Unter den Arkaden tauschten Lehrlinge ihren ersten geschlagenen Kupfernagel. Meiner stammt von meiner späteren Meisterin.',
  ],
  book: {
    title: 'Der krumme Nagel',
    pages: [
      'In der Marktpassage tauschten zwei Lehrlinge ihre ersten Nägel. Einer war schief. Der Meister am Grünen Tor verlangte, ihn wieder einzuschmelzen.',
      'Beim Hochwasser rutschte die Kette am Wehr aus der Führung. Gerade der krumme Nagel hielt sie fest, bis alle oben waren. Der Meister hängte den Nagel danach neben seinen Gesellenbrief.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-kupferarkaden-arcade',
      title: 'Der krumme Nagel · Marktpassage der Kupferschmiede',
      question: 'Wer behielt den krummen Nagel nach dem Tausch?' },
    { id: 'q101', after: 'q100', prefab: 'regional-kupferarkaden-kiln',
      title: 'Der krumme Nagel · Kupferwerk am Grünen Tor',
      question: 'Was hat das missratene Stück am Grünen Tor gehalten?' },
  ],
} satisfies BiomeHistory
