import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Im Nebelwald pfiffen sich die Pilzsammler Familiennamen zu. Unserer hat drei Töne, den letzten ziehst du lang.',
  ],
  book: {
    title: 'Drei Töne heimwärts',
    pages: [
      'Am Gedenkstein hörte der Pilzsammler den Pfiff seiner Familie. Der letzte Ton war zu kurz. Er antwortete trotzdem und wartete, obwohl die Körbe längst voll waren.',
      'Am Tauhof fand er ein fremdes Kind, das den Pfiff nur vom Hören kannte. Es brachte ihm später seinen eigenen Familienruf bei. Seither kennt sein Haus zwei Wege, jemanden heimzurufen.',
      'Im Rufturm liegt für jede Familie ein Holz im Fach, in das ihr Pfiff gekerbt ist. Am Holz des Sammlers war die dritte Kerbe so kurz wie die ersten beiden. Er schnitt sie nach, bis sie lang genug war, und legte ein zweites Holz für den Ruf des Kindes dazu. Wer an der Trommel Dienst hat, liest seither beide ab.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-nebelwald-court',
      title: 'Drei Töne heimwärts · Nebelbecken mit Gedenkstein',
      question: 'Was stimmte mit dem letzten Ton des Familienrufs nicht?' },
    { id: 'q101', after: 'q100', prefab: 'regional-nebelwald-terrace',
      title: 'Drei Töne heimwärts · Tauhof im Nebelwald',
      question: 'Wessen Ruf brachten die Sammler vom Tauhof mit?' },
    { id: 'q102', after: 'q101', prefab: 'expedition-call-tower',
      title: 'Drei Töne heimwärts · Rufturm der sieben Dächer',
      question: 'Was änderte der Sammler im Rufturm an seinem Familienholz?' },
  ],
} satisfies BiomeHistory
