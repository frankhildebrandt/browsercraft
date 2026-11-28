import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Der erste Mensch auf dem Königsgipfel soll ein Ziegenhirt gewesen sein. Die Ziege war ihm allerdings voraus.',
  ],
  book: {
    title: 'Das Seil der Ziege',
    pages: [
      'Auf der Königswarte verzeichnet das Gipfelbuch zuerst einen tiefen Kratzer. Der Schreiber hielt ihn für einen Schaden und wollte das Blatt heraustrennen.',
      'Im Schartenhaus erzählte der Hirt, wie ihn seine Ziege am Strick über den letzten Absatz gezogen hatte. Der Kratzer war ihr Huf. Das Blatt blieb, und der Hirt unterschrieb darunter.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-koenigsgipfel-lookout',
      title: 'Das Seil der Ziege · Königswarte mit Rundbalkon',
      question: 'Was hat die erste Seite im Gipfelbuch zerkratzt?' },
    { id: 'q101', after: 'q100', prefab: 'regional-koenigsgipfel-refuge',
      title: 'Das Seil der Ziege · Schartenhaus am Königspfad',
      question: 'Wer half dem Hirten tatsächlich über den Absatz?' },
  ],
} satisfies BiomeHistory
