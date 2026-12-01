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
      'Die Fährfrau wartete noch am alten Ufer. Für sie richtete Jette am Stamm eine Post ein. Im Buch steckt der erste Umschlag. Wo das Siegel saß, ist noch immer eine kleine Delle im Papier.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-mammutwald-lookout',
      title: 'Der trockene Markt · Rotholzkrone mit Rundgang',
      question: 'Was bewog die Marktfrau, den Markt bei Sonnenschein abzubrechen?' },
    { id: 'q101', after: 'q100', prefab: 'regional-mammutwald-refuge',
      title: 'Der trockene Markt · Wurzelhaus der Riesenbäume',
      question: 'Wie maßen die Händler ihre neuen Stände?' },
    { id: 'q102', prefab: 'mammutwald-crown-post', title: 'Post für die letzte Fähre',
      question: 'Wie erkennt die Fährfrau im Dunkeln einen Brief vom neuen Markt?' },
  ],
} satisfies BiomeHistory
