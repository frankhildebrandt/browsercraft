import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Der Geigenbauer suchte sein Holz nachts aus. Er klopfte an die Stämme und nahm seinen Lehrling als zweites Ohr mit.',
  ],
  book: {
    title: 'Die hohle Geige',
    pages: [
      'Am Schwarzwasser klang ein Stamm so tief wie eine Bratsche. Der Geigenbauer hob die Axt. Sein Lehrling legte das Ohr an die Rinde und hörte neben dem Ton ein Kratzen.',
      'Von der Wipfelbrücke sahen sie am Abend Junge aus der Höhlung kriechen. Die Axt blieb stumpf. Für seine schönste Geige nahm der Meister später einen bereits gefallenen Ast.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-ebenholzdschungel-court',
      title: 'Die hohle Geige · Lianenhof am Schwarzwasser',
      question: 'Was hörte der Lehrling, als der Meister schon die Axt hob?' },
    { id: 'q101', after: 'q100', prefab: 'regional-ebenholzdschungel-span',
      title: 'Die hohle Geige · Ebenholzbrücke am Wipfel',
      question: 'Woher bekam der Geigenbauer schließlich sein Holz?' },
  ],
} satisfies BiomeHistory
