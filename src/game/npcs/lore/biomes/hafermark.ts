import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Beim letzten Frostjahr hob jede Familie eine Handvoll Hafer für die Aussaat auf. Seither bleibt beim Erntefest eine Schale unberührt.',
  ],
  book: {
    title: 'Der letzte Scheffel',
    pages: [
      'Im Backhaus stand nach dem Frost noch ein Scheffel Hafer. Der Bäcker hätte daraus für alle ein einziges Frühstück backen können. Er schloss die Ofentür.',
      'Am Garbenhof teilte er das Korn in kleine Säckchen für die Aussaat. Bis zum Sommer kochte das Dorf dünne Suppe. Den ersten neuen Laib brachen sie in genau so viele Stücke wie damals die Saat.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-hafermark-refuge',
      title: 'Der letzte Scheffel · Backhaus der Kornstraße',
      question: 'Warum schloss der Bäcker vor einem vollen Scheffel den Ofen?' },
    { id: 'q101', after: 'q100', prefab: 'regional-hafermark-terrace',
      title: 'Der letzte Scheffel · Hafergarbenhof',
      question: 'Wie wurden aus einem Frühstück die Brote des nächsten Jahres?' },
  ],
} satisfies BiomeHistory
