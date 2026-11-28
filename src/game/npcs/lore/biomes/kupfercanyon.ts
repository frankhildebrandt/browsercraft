import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Grüne Finger galten unter den ersten Erzsuchern als Glückszeichen. Die Kinder halfen mit Beerenfarbe nach.',
  ],
  book: {
    title: 'Die grünen Hände',
    pages: [
      'An der verlassenen Schmelze wartete ein Kind mit grün gefärbten Fingern auf seinen Vater. Die Erzsucher lachten, bis das Kind auf die leere Hängebahn zeigte.',
      'Von der Aussicht erkannten sie den gekippten Förderkorb. Der Vater saß unverletzt auf einem Vorsprung. Als man ihn hochzog, färbte der Beerensaft an seinem Hemd ab.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-kupfercanyon-kiln',
      title: 'Die grünen Hände · Verlassene Kupferschmelze',
      question: 'Woran erkannte das Kind den Unfall an der Förderbahn?' },
    { id: 'q101', after: 'q100', prefab: 'regional-kupfercanyon-lookout',
      title: 'Die grünen Hände · Kupferspur-Aussicht',
      question: 'Von welchem Vorsprung konnte man den Korb sehen?' },
  ],
} satisfies BiomeHistory
