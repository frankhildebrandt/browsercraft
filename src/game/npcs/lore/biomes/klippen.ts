import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Die Kreideschiffer schrieben Abschiedsgrüße auf dunklen Schiefer. Die Flut wusch ihn blank für die nächste Fahrt.',
  ],
  book: {
    title: 'Der blanke Schiefer',
    pages: [
      'Am Kreidepass schrieb ein Schiffer seinen Abschied so dicht, dass kein Platz für die Antwort blieb. Seine Schwester legte die Tafel oben auf den Bogen, weit über der Flut.',
      'Von der Klippenwacht sah sie nach Wochen sein Segel wieder. Sie wusch den Stein selbst und schrieb ein einziges Wort darauf. Willkommen. Die Tafel blieb danach am Kai.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-klippen-arcade',
      title: 'Der blanke Schiefer · Kreidepass mit Felsbogen',
      question: 'Für wen wurde die letzte Zeile so klein geschrieben?' },
    { id: 'q101', after: 'q100', prefab: 'regional-klippen-lookout',
      title: 'Der blanke Schiefer · Klippenwacht an der Brandung',
      question: 'Warum trug die Schwester die Schiefertafel zum Kai?' },
  ],
} satisfies BiomeHistory
