import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Wenn ein Schiff im Sturm heimkam, nagelten die Zimmerleute seinen schlimmsten gebrochenen Spant über die Werkbank. Daraus lernten drei Generationen.',
  ],
  book: {
    title: 'Die krumme Spante',
    pages: [
      'Von der Ankerwacht sah die Zimmerin ihr erstes Schiff schief in den Hafen laufen. Sie schämte sich und wollte die gebrochene Spante noch vor Tagesanbruch verbrennen.',
      'Am Außenpier zeigte ihr der Steuermann, wo das Holz nachgegeben hatte und der Rumpf dadurch heil geblieben war. Sie hängte die Spante über die Werkbank. Ihre Lehrlinge mussten den Bruch mit geschlossenen Augen ertasten.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-sturmwerften-lookout',
      title: 'Die krumme Spante · Ankerwacht bei schwerer See',
      question: 'Warum wollte die Zimmerin die beschädigte Spante verbrennen?' },
    { id: 'q101', after: 'q100', prefab: 'regional-sturmwerften-waterfront',
      title: 'Die krumme Spante · Sturmwerft am Außenpier',
      question: 'Was fühlten die Lehrlinge auf der Innenseite des Holzes?' },
  ],
} satisfies BiomeHistory
