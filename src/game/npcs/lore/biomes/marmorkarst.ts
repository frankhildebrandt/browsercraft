import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Die Steinmetze nannten jede neue Höhle nach dem ersten Wort, das darin widerhallte. Eine hieß tatsächlich „Huch“.',
  ],
  book: {
    title: 'Ein Name im Stein',
    pages: [
      'Im Gratforum hörte eine Steinmetzin ihren eigenen Ruf erst nach drei Atemzügen wieder. Unter den Füßen musste ein großer Hohlraum liegen. Sie stoppte die Arbeiten.',
      'Im Quellgarten fanden sie den schmalen Ausgang der Höhle. Aus ihm floss das Trinkwasser. Die Frau durfte der geretteten Quelle einen Namen geben. Sie nannte sie Huch, genau wie ihren ersten Ruf.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-marmorkarst-court',
      title: 'Ein Name im Stein · Gratforum aus Travertin',
      question: 'Was verriet das verzögerte Echo der Steinmetzin?' },
    { id: 'q101', after: 'q100', prefab: 'regional-marmorkarst-terrace',
      title: 'Ein Name im Stein · Marmorischer Quellgarten',
      question: 'Warum hätte der nächste Sprengschnitt das Dorf durstig gemacht?' },
  ],
} satisfies BiomeHistory
