import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Die Hirten zählten früher den Donner in Atemzügen. Mein Vater schwor, die älteste Kuh sei bei Gewitter immer vor ihm zu Hause gewesen.',
  ],
  book: {
    title: 'Die Kuh mit dem halben Horn',
    pages: [
      'Beim ersten Donner verließ die älteste Kuh das Lager. Ein Mädchen folgte ihr, während die Erwachsenen die restliche Herde zusammentrieben.',
      'Von der Sturmwarte sah das Mädchen, wie Wasser durch das verlassene Lager schoss. Noch heute beginnt die Geschichte vom großen Hochwasser mit einer Kuh, die angeblich zu früh nach Hause wollte.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-donnerweiden-camp',
      title: 'Die Kuh mit dem halben Horn · Geschütztes Weidencamp',
      question: 'Was trieb die alte Kuh aus dem Lager?' },
    { id: 'q101', after: 'q100', prefab: 'regional-donnerweiden-lookout',
      title: 'Die Kuh mit dem halben Horn · Sturmwarte der Donnerweiden',
      question: 'Was konnte man von der Warte sehen, das unten niemand bemerkte?' },
  ],
} satisfies BiomeHistory
