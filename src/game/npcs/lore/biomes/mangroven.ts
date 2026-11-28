import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Wir gaben den Wurzelbögen Namen. Mein Vater sagte zur Fährfrau nur „durch Gretas Knie“, und sie kannte den Heimweg.',
  ],
  book: {
    title: 'Gretas Knie',
    pages: [
      'Als die Flut die Gezeitenschwelle überrollte, fehlte am Anleger eine Fähre. Auf der Tafel stand als Ziel nur ein Frauenname. Der neue Lotse wusste damit nichts anzufangen.',
      'Am Wurzelkanal zeigte ihm ein Kind den geknickten Bogen, den alle Gretas Knie nannten. Sie fanden die Fähre dahinter im Stillwasser. Der Lotse lernte danach zuerst die Namen der Kinder und dann die der Kanäle.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-mangroven-reef',
      title: 'Gretas Knie · Versunkene Gezeitenschwelle',
      question: 'Warum half der Name auf der Tafel dem Lotsen nicht?' },
    { id: 'q101', after: 'q100', prefab: 'regional-mangroven-waterfront',
      title: 'Gretas Knie · Wurzelkanal-Landungsplatz',
      question: 'Wer kann Gretas Knie vom Wasser aus erkennen?' },
  ],
} satisfies BiomeHistory
