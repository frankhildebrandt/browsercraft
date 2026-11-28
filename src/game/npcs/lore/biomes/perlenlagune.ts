import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Die Taucherin Ada trug eine schiefe Perle am Ohr. Alle runden hatte sie verkauft, doch diese erkannte sie unter hundert wieder.',
  ],
  book: {
    title: 'Adas schiefe Perle',
    pages: [
      'Im versunkenen Hof hatte Ada als Kind mit ihrer Schwester getaucht. Als ein Händler behauptete, der Hof sei immer sein Eigentum gewesen, verlangte der Rat einen Zeugen. Die Schwester war längst auf See.',
      'Vom Ausguck sah Ada bei Niedrigwasser die alte Stufe. In ihre Kante passte die schiefe Perle genau. Unter der Stufe fanden sie das Muschelkästchen der Mädchen und darin die Abrechnung einer ganzen Fischerzunft. Der Hof gehört ihr bis heute.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-perlenlagune-reef',
      title: 'Adas schiefe Perle · Versunkener Hof der Perlfischer',
      question: 'Womit konnte Ada ihren Anspruch auf den Hof belegen?' },
    { id: 'q101', after: 'q100', prefab: 'regional-perlenlagune-waterfront',
      title: 'Adas schiefe Perle · Perlfischerhaus mit Ausguck',
      question: 'Was ließ sich vom Ausguck bei Niedrigwasser erkennen?' },
  ],
} satisfies BiomeHistory
