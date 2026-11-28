import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Die Hirten nähten rote Flicken in ihre Mäntel. Im hohen Gras sah man vom Nachbarn manchmal nur den Flicken.',
  ],
  book: {
    title: 'Der rote Flicken',
    pages: [
      'Am Ockerwall verschwand eine ganze Herde im hohen Gras. Ein kleiner roter Fleck bewegte sich weiter, obwohl die Tiere stehen blieben. Der alte Hirt folgte ihm auf den Knien.',
      'Am Lehmhof brachte er ein Lamm heim, das sich mit dem Mantelflicken am Horn verfangen hatte. Seither nähen die Familien ihre Flicken mit einem Faden an, der im Ernstfall nachgibt.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-steppe-camp',
      title: 'Der rote Flicken · Viehweg am Ockerwall',
      question: 'Was bewegte den roten Flicken gegen den Wind?' },
    { id: 'q101', after: 'q100', prefab: 'regional-steppe-terrace',
      title: 'Der rote Flicken · Lehmhof der Grasmark',
      question: 'Warum nähen wir heute mit schwächerem Faden?' },
  ],
} satisfies BiomeHistory
