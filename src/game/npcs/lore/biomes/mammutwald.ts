import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Unter einem einzigen gefallenen Stamm hielt früher ein ganzer Jahrmarkt im Trockenen ab.',
  ],
  book: {
    title: 'Der trockene Markt',
    pages: [
      'Von der Rotholzkrone sah die Marktfrau das Regenband früher als die anderen. Sie ließ die Stände abbauen, obwohl gerade die ersten Käufer kamen.',
      'Beim Wurzelhaus führte sie alle unter den gefallenen Stamm. Die Händler maßen ihre Standbreiten an seinen Jahresringen. Als die Sonne kam, wollte niemand mehr zurück auf den alten Platz.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-mammutwald-lookout',
      title: 'Der trockene Markt · Rotholzkrone mit Rundgang',
      question: 'Was bewog die Marktfrau, den Markt bei Sonnenschein abzubrechen?' },
    { id: 'q101', after: 'q100', prefab: 'regional-mammutwald-refuge',
      title: 'Der trockene Markt · Wurzelhaus der Riesenbäume',
      question: 'Wie maßen die Händler ihre neuen Stände?' },
  ],
} satisfies BiomeHistory
