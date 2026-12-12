import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Mein Großvater wollte seiner Liebsten ein Moorlicht schenken. Er kam mit leeren Händen zurück. Sie ging am nächsten Abend mit.',
  ],
  book: {
    title: 'Geliehenes Licht',
    pages: [
      'In der versunkenen Schilfhalle verlor ein junger Mann die Flasche, mit der er ein Moorlicht fangen wollte. Im Dunkeln fand er den Steg nicht mehr.',
      'Seine Liebste wartete an der Moorspur und stellte ihre Laterne auf das Wasser. Dem Spiegelbild konnte er folgen. Die leere Flasche haben sie später nie vermisst.',
      'Jahre später stülpten die beiden einen Kupferkessel über ein Blasenloch im Moor und legten einen Stein darauf. Am Morgen hatte sich der Kessel eine Handbreit gehoben. Heute steht dort die Glocke. Wer abends eine Laterne an ihr füllt, hängt sie am Morgen an denselben Haken zurück.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-leuchtmoor-reef',
      title: 'Geliehenes Licht · Versunkene Schilfhalle',
      question: 'Warum verlor der junge Mann seine Flasche im Moor?' },
    { id: 'q101', after: 'q100', prefab: 'regional-leuchtmoor-waterfront',
      title: 'Geliehenes Licht · Moorspur über den Flachwassern',
      question: 'Welchem Licht folgte er tatsächlich nach Hause?' },
    { id: 'q102', after: 'q101', prefab: 'expedition-marsh-gas-bell',
      title: 'Geliehenes Licht · Der Kessel über dem Blasenloch',
      question: 'Womit fingen die beiden das Moorlicht am Ende doch?' },
  ],
} satisfies BiomeHistory
