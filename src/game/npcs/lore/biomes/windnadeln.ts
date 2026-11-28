import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Ein Flötenmacher schwor, seine schönste Melodie zwischen den Felsnadeln gehört zu haben. Dafür verlangte der Wind nie einen Taler.',
  ],
  book: {
    title: 'Der Atem der Nadeln',
    pages: [
      'Im Leezelt konnte der Flötenmacher drei Töne des Windlieds nachspielen. Der vierte fehlte ihm. Er feilte so lange am Mundstück, bis überhaupt kein Ton mehr kam.',
      'Am Observatorium verstummte bei Windstille auch der Fels. Erst als sein Lehrling neben ihm einatmete, hörte er den vierten Ton. Beim nächsten Fest spielten sie das Lied zu zweit.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-windnadeln-camp',
      title: 'Der Atem der Nadeln · Leezelt am Steinpfad',
      question: 'Weshalb hat der Flötenmacher sein Mundstück fast durchgefeilt?' },
    { id: 'q101', after: 'q100', prefab: 'regional-windnadeln-lookout',
      title: 'Der Atem der Nadeln · Windnadel-Observatorium',
      question: 'Woher kam der vierte Ton bei Windstille?' },
  ],
} satisfies BiomeHistory
