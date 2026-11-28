import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Unser erster Fährmann band Glöckchen an die Weiden. Bei Nebel ruderte er von Stimme zu Stimme.',
  ],
  book: {
    title: 'Die verstummte Weide',
    pages: [
      'Vom Weidenhorst zählte der Fährmann seine Glocken. Eine schwieg. Er steuerte auf die Lücke zu und fand einen gekenterten Kahn im Geäst. Ein Kind hielt den Klöppel fest, damit man es bemerkte.',
      'An der Riedwacht band der Fährmann danach zwei Glocken nebeneinander. Eine durfte jeder zum Spielen nehmen. Die andere sollte nur schweigen, wenn wirklich jemand Hilfe brauchte.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-sumpf-lookout',
      title: 'Die verstummte Weide · Weidenhorst',
      question: 'Wer ließ die Weide mitten im Nebel verstummen?' },
    { id: 'q101', after: 'q100', prefab: 'regional-sumpf-waterfront',
      title: 'Die verstummte Weide · Riedwacht',
      question: 'Weshalb hängen an der Riedwacht zwei verschiedene Glocken?' },
  ],
} satisfies BiomeHistory
