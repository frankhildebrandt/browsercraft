import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Unsere Gärtnerin maß die Beete nach der Flut. Ihr Kalender hatte zwölf Muscheln und keinen einzigen Wochentag.',
  ],
  book: {
    title: 'Die dreizehnte Muschel',
    pages: [
      'Im Riffgarten überflutete die See ein frisch bestelltes Beet. Die Gärtner beschuldigten die Hüterin, die Muscheln auf ihrem Kalender vertauscht zu haben.',
      'Oben unter dem Säulendach zeigte sie ihnen zwölf unversehrte Schalen und eine dreizehnte mit einem Riss. Damit hatte ihre Mutter außergewöhnliche Fluten vermerkt. Sie legten das nächste Beet eine Stufe höher an.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-flutgarten-reef',
      title: 'Die dreizehnte Muschel · Riffgarten der drei Durchgänge',
      question: 'Wer hat den Garten trotz richtig gezählter Gezeiten verloren?' },
    { id: 'q101', after: 'q100', prefab: 'regional-flutgarten-terrace',
      title: 'Die dreizehnte Muschel · Oberer Flutgarten mit Säulendach',
      question: 'Wozu diente die gesprungene Schale im Kalender?' },
  ],
} satisfies BiomeHistory
