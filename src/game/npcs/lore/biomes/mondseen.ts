import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Die Fischer ließen früher beim Vollmond eine Schale auf dem See treiben. Darin fuhr das Spiegelbild mit ihnen heim.',
  ],
  book: {
    title: 'Die zweite Schale',
    pages: [
      'Im Hof des Mondspiegels setzte ein Fischer zwei Schalen aus. Eine trieb zum Ufer, die andere blieb über einer dunklen Stelle stehen. Er ließ sein Netz sinken und fühlte Holz.',
      'Am Klanghof erkannten die Alten am geborgenen Riemen das Boot ihrer seit Jahren vermissten Schwester. Sie stellten die Schale bei jedem Vollmond wieder aufs Wasser, nun mit ihrem Namen am Rand.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-mondseen-reef',
      title: 'Die zweite Schale · Versunkener Hof des Mondspiegels',
      question: 'Warum blieb die zweite Schale mitten im See liegen?' },
    { id: 'q101', after: 'q100', prefab: 'regional-mondseen-waterfront',
      title: 'Die zweite Schale · Klanghof am Mondsee',
      question: 'Woran erkannte der Lehrer den geborgenen Riemen?' },
  ],
} satisfies BiomeHistory
