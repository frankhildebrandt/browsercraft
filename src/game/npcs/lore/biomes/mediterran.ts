import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Als das Öl knapp war, gab jedes Haus einen Löffel fürs Hafenlicht. Daher kommt unser kleiner Löffel am Abendbrottisch.',
  ],
  book: {
    title: 'Ein Löffel Öl',
    pages: [
      'In der Bernsteinloggia brannte das Hafenlicht nur noch bis Mitternacht. Die Händler wollten es löschen, sobald die letzte bezahlte Fracht im Hafen lag.',
      'Im Presshaus sammelte die Tochter des Müllers aus jeder Küche einen Löffel Öl. Gegen Morgen lief ein Boot ohne Ladung ein. An Bord saßen die Männer, die das nächste Jahr die Oliven ernten sollten.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-mediterran-arcade',
      title: 'Ein Löffel Öl · Bernsteinloggia',
      question: 'Für welche Schiffe sollte das Hafenlicht noch brennen?' },
    { id: 'q101', after: 'q100', prefab: 'regional-mediterran-terrace',
      title: 'Ein Löffel Öl · Olivenhang mit Presshaus',
      question: 'Wer war an Bord des letzten Bootes ohne Fracht?' },
  ],
} satisfies BiomeHistory
