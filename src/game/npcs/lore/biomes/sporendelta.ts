import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Im Delta färbten Sporen die Segel violett. Unsere Boote erkannte man im fremden Hafen schon von der Mole aus.',
  ],
  book: {
    title: 'Das violette Segel',
    pages: [
      'Am Sporenring färbte sich das neue Segel eines Jungen über Nacht violett. Der Händler verweigerte die Abnahme. So blieb dem Jungen nur, mit dem verdorbenen Tuch selbst auszulaufen.',
      'Vom Schöpfsteg sah man das Segel noch im dicksten Dunst. Als ein Kahn abtrieb, folgte die Rettungsmannschaft seinem violetten Schimmer. Bald musste der Junge auch die Segel der Nachbarn färben.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-sporendelta-court',
      title: 'Das violette Segel · Violetter Sporenring',
      question: 'Warum wollte der Händler das neue Segel nicht abnehmen?' },
    { id: 'q101', after: 'q100', prefab: 'regional-sporendelta-waterfront',
      title: 'Das violette Segel · Delta-Schöpfsteg',
      question: 'Was konnte man vom Schöpfsteg aus durch den Dunst erkennen?' },
  ],
} satisfies BiomeHistory
