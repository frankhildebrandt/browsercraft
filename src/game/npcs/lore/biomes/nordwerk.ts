import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Im Nordwerk schlug der Schichtführer mit einem Löffel an die warme Suppenkanne. Den Ton hörten die Bergleute lieber als jede Glocke.',
  ],
  book: {
    title: 'Die stumme Kanne',
    pages: [
      'Am Polarkai warteten die Bergleute vergeblich auf das Zeichen zur Suppe. Nur ein leises Scharren kam aus dem Vorratsstollen. Der Vorarbeiter wollte die nächste Schicht schicken.',
      'Im Versorgungshaus fehlte der Koch. Sie fanden ihn hinter einer klemmenden Tür, wo er mit dem letzten Löffel gegen seine Kanne schlug. Seitdem geht beim ersten ausbleibenden Schlag jemand nachsehen.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-nordwerk-arcade',
      title: 'Die stumme Kanne · Polarkai mit Vorratsstollen',
      question: 'Welches Geräusch blieb am Polarkai aus?' },
    { id: 'q101', after: 'q100', prefab: 'regional-nordwerk-refuge',
      title: 'Die stumme Kanne · Nordwerk-Versorgungshaus',
      question: 'Warum konnte der Koch nicht zum Schichtwechsel erscheinen?' },
  ],
} satisfies BiomeHistory
