import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Die Köhler zahlten ihre Schulden mit Kienspan. Bei uns sagt man bis heute „ein Abend Licht“, wenn man jemandem etwas schuldet.',
  ],
  book: {
    title: 'Ein Abend auf Kredit',
    pages: [
      'Am Köhlerhaus bat eine Näherin um Licht für einen letzten Auftrag. Sie hatte kein Geld. Der Köhler gab ihr einen Span für jeden Knopf an seiner Jacke.',
      'In der Harzhütte nähte sie nachts die zerrissenen Mäntel seiner ganzen Mannschaft. Als er nach dem Preis fragte, zählte sie seine Knöpfe. Seine Rechnung war längst bezahlt.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-nadelwald-kiln',
      title: 'Ein Abend auf Kredit · Köhlerhaus an der Fichtenrinne',
      question: 'Wie zählte der Köhler die Lichtspäne für die Näherin ab?' },
    { id: 'q101', after: 'q100', prefab: 'regional-nadelwald-refuge',
      title: 'Ein Abend auf Kredit · Harzhütte der Hochfichten',
      question: 'Wer hat die Arbeit für die Mäntel bezahlt?' },
  ],
} satisfies BiomeHistory
