import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Ein Salzhändler versprach seiner Braut einen schneeweißen Hof im Hochsommer. Hier konnte er Wort halten.',
  ],
  book: {
    title: 'Schnee im Hochsommer',
    pages: [
      'Am weißen Tor versprach ein Salzhändler seiner Braut einen Hof voll Schnee. Die Nachbarn trugen nachts Salz herbei. Beim ersten Regen lief ihr Geschenk in die Beete.',
      'Im Siederhof legte das Paar Rinnen an, um die Lake aufzufangen. Es gewann das Salz zurück und bezahlte damit die verdorbene Ernte. Zur nächsten Hochzeit streuten die Nachbarn Blüten.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-salzpfanne-arcade',
      title: 'Schnee im Hochsommer · Weißes Tor am Salzweg',
      question: 'Was wurde aus dem versprochenen Schnee, als es regnete?' },
    { id: 'q101', after: 'q100', prefab: 'regional-salzpfanne-terrace',
      title: 'Schnee im Hochsommer · Salzsiederhof mit Trockenbeeten',
      question: 'Wie hat das Paar die verdorbenen Beete bezahlt?' },
  ],
} satisfies BiomeHistory
