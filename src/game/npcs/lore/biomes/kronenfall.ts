import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Als die Krone fiel, rettete der Hofkoch das Sauerteigglas. Vom König weiß keiner mehr den Namen. Sein Brot backen wir heute noch.',
  ],
  book: {
    title: 'Das Glas im Mehlsack',
    pages: [
      'Im Wachhof durchsuchten Soldaten jeden Wagen nach dem Siegel der Krone. Den Mehlsack des Hofkochs ließen sie passieren. Er hielt ihn den ganzen Weg aufrecht.',
      'Im Speicher hob er ein Glas warmen Sauerteig aus dem Mehl. Er buk für beide Seiten der Barrikade. Im neuen Backbuch steht bei der Herkunft nur ein fettiger Daumenabdruck.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-kronenfall-arcade',
      title: 'Das Glas im Mehlsack · Verfallener Wachhof',
      question: 'Was hat der Koch im Mehlsack an den Wachen vorbeigetragen?' },
    { id: 'q101', after: 'q100', prefab: 'regional-kronenfall-refuge',
      title: 'Das Glas im Mehlsack · Speicherhaus der alten Krone',
      question: 'Warum bekamen beide Seiten Brot aus demselben Ofen?' },
  ],
} satisfies BiomeHistory
