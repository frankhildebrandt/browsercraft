import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Unser Färber sammelte jeden Herbst das erste rote Blatt. So wussten seine Lehrlinge, welchen Ton er meinte.',
  ],
  book: {
    title: 'Das Blatt im Ärmel',
    pages: [
      'Im Laubwindhaus erhielt der Färber einen Auftrag für den Mantel einer Witwe. Sie wollte das Rot des Baums, unter dem sie ihren Mann kennengelernt hatte. Er brachte sieben Muster. Keines passte.',
      'Im Obstgarten drehte die Witwe ein Blatt um. Sie meinte die matte Unterseite, die man vom Gras aus sieht. Der Lehrling saß den ganzen Nachmittag unter dem Baum, ehe er an den Kessel ging.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-herbstwald-refuge',
      title: 'Das Blatt im Ärmel · Laubwindhaus',
      question: 'Warum lehnte die Witwe jedes rote Muster ab?' },
    { id: 'q101', after: 'q100', prefab: 'regional-herbstwald-terrace',
      title: 'Das Blatt im Ärmel · Ahornobstgarten',
      question: 'Von welcher Seite hatte sie das erste Blatt gesehen?' },
  ],
} satisfies BiomeHistory
