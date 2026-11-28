import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Im Dämmerhain rief meine Mutter uns mit zwei Holzlöffeln heim. Auf ihren Ruf antwortete manchmal ein Specht.',
  ],
  book: {
    title: 'Die Antwort im Dunkeln',
    pages: [
      'Im Blütenhof schlug eine Köchin die Löffel aneinander. Drei Abende antwortete ihr etwas aus derselben Richtung, obwohl der Specht längst fortgezogen war.',
      'Die Sporenkundler hatten einen Jungen mit verletztem Fuß aufgenommen. Er konnte ihren Dialekt kaum sprechen, kannte aber den Ruf zum Abendessen. Seine Mutter holte ihn noch in derselben Nacht.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-daemmerhain-court',
      title: 'Die Antwort im Dunkeln · Dämmerhof der Nachtblüten',
      question: 'Wie unterschied die Köchin ein Kind von einem Specht?' },
    { id: 'q101', after: 'q100', prefab: 'regional-daemmerhain-refuge',
      title: 'Die Antwort im Dunkeln · Waldhaus der Sporenkundler',
      question: 'Wer gab dem Jungen den zweiten Löffel?' },
  ],
} satisfies BiomeHistory
