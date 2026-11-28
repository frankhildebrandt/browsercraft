import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Hier bogen die Kinder junge Wurzeln zu Stufen. Als meine Mutter alt war, stieg sie auf ihrer eigenen Kindertreppe hinunter.',
  ],
  book: {
    title: 'Die lebende Treppe',
    pages: [
      'Am Wurzelwall wollte man die schiefen Stufen absägen. Die neue Treppe sollte für alle gleich hohe Tritte haben. Eine alte Frau bat darum, bis zum Abend zu warten.',
      'Vom Kronendach stieg sie im Dunkeln herab, ohne ein einziges Mal danebenzutreten. Jede Stufe war mit ihr gewachsen. Die Tischler bauten ihre gerade Treppe daneben und ließen beide Wege offen.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-wurzelwildnis-court',
      title: 'Die lebende Treppe · Alter Wurzelwall mit Tor',
      question: 'Wer hatte einen Grund, die krummen Stufen zu behalten?' },
    { id: 'q101', after: 'q100', prefab: 'regional-wurzelwildnis-span',
      title: 'Die lebende Treppe · Wurzelwildnis-Kronendach',
      question: 'Wie kam die alte Frau ohne Licht bis nach unten?' },
  ],
} satisfies BiomeHistory
