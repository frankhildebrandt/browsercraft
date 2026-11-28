import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Die Karawanenführer nannten den schwarzen Basalt ihren Ofen. Zum Abendbrot gab es oft Fladen vom sonnenheißen Stein.',
  ],
  book: {
    title: 'Der gesprungene Stein',
    pages: [
      'Am Säulenpass zerbrach der Backstein der Karawane. Der jüngste Treiber trug beide Hälften weiter, obwohl man ihm sagte, er solle das Gewicht sparen.',
      'Die Glaswerker setzten eine Hälfte vor ihren Ofen. Die andere nahm die Karawane mit. An beiden Enden des Passes lag fortan ein warmer Platz für das erste Brot der Ankommenden.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-basaltwueste-court',
      title: 'Der gesprungene Stein · Schwarzer Säulenpass',
      question: 'Warum trug der Junge beide Hälften weiter?' },
    { id: 'q101', after: 'q100', prefab: 'regional-basaltwueste-kiln',
      title: 'Der gesprungene Stein · Glaswerk der Basaltwüste',
      question: 'Wo ist die andere Hälfte des Backsteins geblieben?' },
  ],
} satisfies BiomeHistory
