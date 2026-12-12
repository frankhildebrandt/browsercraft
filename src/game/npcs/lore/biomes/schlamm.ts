import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Als der Schlamm den Weg verschluckte, trug der Briefbote Stelzen. Seine Post kam trocken an. Seine Hose selten.',
  ],
  book: {
    title: 'Der Brief auf Stelzen',
    pages: [
      'Bei der Zieglerei sank der Bote bis zur Brust ein. Er hielt die Post über den Kopf, bis ihm zwei Frauen lange Brennstäbe zuschoben. Auf ihnen erreichte er festes Land.',
      'Die Schlickwerft machte ihm aus den Stäben die ersten Stelzen. Den Brief, den er gerettet hatte, durfte er selbst öffnen. Seine Schwester schrieb, dass sie nach Hause kam.',
      'Die Schwester kam bei Land unter. Das Boot setzte sie am Fuß der Warft ab, wo das Wasser noch hüfttief stand. Der Bote ging ihr auf den Stelzen entgegen und trug ihren Koffer hinauf. Die Stelzen stehen seitdem neben der Tür. Den Koffer hat sie nie ganz ausgepackt.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-schlamm-kiln',
      title: 'Der Brief auf Stelzen · Zieglerei am Watt',
      question: 'Wer warf dem Briefboten die ersten Stäbe zu?' },
    { id: 'q101', after: 'q100', prefab: 'regional-schlamm-waterfront',
      title: 'Der Brief auf Stelzen · Schlickwerft',
      question: 'Für wen war der Brief bestimmt, den er über den Kopf hielt?' },
    { id: 'q102', after: 'q101', prefab: 'expedition-sister-warft',
      title: 'Der Brief auf Stelzen · Schwesternwarft',
      question: 'Was steht seit der Heimkehr der Schwester neben der Tür des Langhauses?' },
  ],
} satisfies BiomeHistory
