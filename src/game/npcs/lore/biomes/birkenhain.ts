import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Die Hebamme schrieb Geburtstage auf lose Birkenrinde. Mein Großvater bewahrte seinen im Hut auf.',
  ],
  book: {
    title: 'Ein Geburtstag aus Rinde',
    pages: [
      'In der Birkenküche fand die Hebamme einen Streifen ohne Namen. Die Mutter war weitergezogen, ehe jemand das Kind ins Dorfregister schreiben konnte.',
      'Am Trockenhof erkannte Jahre später eine Reisende den linken Daumenabdruck ihrer Mutter auf der Rinde. Sie schrieb ihren Namen selbst dazu. Von da an blieb auf jedem Streifen Platz für die eigene Hand.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-birkenhain-refuge',
      title: 'Ein Geburtstag aus Rinde · Birkenrindenküche',
      question: 'Warum ließ die Hebamme eine Rinde unbeschriftet?' },
    { id: 'q101', after: 'q100', prefab: 'regional-birkenhain-terrace',
      title: 'Ein Geburtstag aus Rinde · Weißholz-Trockenhof',
      question: 'Woran erkannte die Reisende ihre Mutter?' },
  ],
} satisfies BiomeHistory
