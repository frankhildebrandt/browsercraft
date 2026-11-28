import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Meine Mutter konnte am Echo hören, auf welcher Alm mein Onkel sang. Falsch gesungen hat er auf allen.',
  ],
  book: {
    title: 'Der dritte Ruf',
    pages: [
      'Als die Lawine den Steig nahm, hörte Leni von der Warte zwei Rufe. Nur einer kam zurück. Sie band ihr Seil um den Pfosten und sang die schiefe Strophe ihres Bruders.',
      'In der Hütte antwortete jemand mit der richtigen Melodie. Es war ein fremder Hirte, der den Bruder im Schnee gefunden hatte. Seitdem endet das Lied hier mit zwei verschiedenen Stimmen.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-alpen-lookout',
      title: 'Der dritte Ruf · Steinbockwarte',
      question: 'Wo hatte Leni ihr Seil befestigt?' },
    { id: 'q101', after: 'q100', prefab: 'regional-alpen-refuge',
      title: 'Der dritte Ruf · Lärchenjochhütte',
      question: 'Wer sang aus der Hütte zurück?' },
  ],
} satisfies BiomeHistory
