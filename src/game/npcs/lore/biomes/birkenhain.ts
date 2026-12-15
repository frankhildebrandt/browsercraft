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
      'In der Giebelzeile führt ein Gang aus Soden von der Haustür bis zur hinteren Stube. Dort kam das Kind zur Welt. Die Mutter aß aus der Schale für Reisende und ging vor Tag durch die Hintertür, die sonst nur das Gesinde nimmt. Vorn hat sie deshalb niemand gehen sehen. Die Schale stand gespült auf dem Bett.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-birkenhain-refuge',
      title: 'Ein Geburtstag aus Rinde · Birkenrindenküche',
      question: 'Warum ließ die Hebamme eine Rinde unbeschriftet?' },
    { id: 'q101', after: 'q100', prefab: 'regional-birkenhain-terrace',
      title: 'Ein Geburtstag aus Rinde · Weißholz-Trockenhof',
      question: 'Woran erkannte die Reisende ihre Mutter?' },
    { id: 'q102', after: 'q101', prefab: 'expedition-turf-gables',
      title: 'Ein Geburtstag aus Rinde · Giebelzeile am Sodengang',
      question: 'Durch welche Tür verließ die Mutter die Giebelzeile?' },
  ],
} satisfies BiomeHistory
