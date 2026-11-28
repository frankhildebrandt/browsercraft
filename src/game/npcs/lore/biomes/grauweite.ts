import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Mitten in der Weite fand mein Vater eine Muschel. Seitdem grüßte er beim Pflügen jeden Morgen das Meer unter seinen Füßen.',
  ],
  book: {
    title: 'Das Ohr der Weite',
    pages: [
      'Am Karawanenfeuer wollte niemand glauben, dass die weiße Schale aus einem Acker kam. Der Pflüger versprach, am Morgen ihre Schwester zu holen.',
      'Im Schalenhof brach er einen Kalkbrocken auf. Darin lagen Dutzende winzige Muscheln, enger beieinander als Korn in einer Ähre. Den Brocken ließ er ganz, damit auch die Kinder das alte Meer sehen konnten.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-grauweite-camp',
      title: 'Das Ohr der Weite · Kalkstaub-Karawanenlager',
      question: 'Wie kam eine Muschel in den Pflugboden?' },
    { id: 'q101', after: 'q100', prefab: 'regional-grauweite-court',
      title: 'Das Ohr der Weite · Schalenhof der Grauweite',
      question: 'Warum ließ der Pflüger den zweiten Fund im Kalk?' },
  ],
} satisfies BiomeHistory
