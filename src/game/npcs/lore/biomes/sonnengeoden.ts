import type { BiomeHistory } from '../biome-history'

export default {
  stories: [
    'Meine Schwester bekam eine ungeöffnete Geode zur Hochzeit. Nach fünfzig Jahren wollten beide immer noch lieber raten, welche Farbe darin steckt.',
  ],
  book: {
    title: 'Ein ungeöffnetes Geschenk',
    pages: [
      'Im Hof der Sonnenlinsen stritten zwei Lehrlinge über die Farbe im Innern einer Geode. Am Hochzeitstag legten sie den Stein zwischen sich und beschlossen, am nächsten Jahrestag nachzusehen.',
      'Fünfzig Jahre später trugen sie ihn zur Schleiferei. Der Schleifer spannte sein Rad. Da fiel ihnen noch eine mögliche Farbe ein. Sie trugen den Stein lachend wieder fort.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-sonnengeoden-court',
      title: 'Ein ungeöffnetes Geschenk · Hof der Sonnenlinsen',
      question: 'Was wetteten die beiden Lehrlinge auf die Farbe der Geode?' },
    { id: 'q101', after: 'q100', prefab: 'regional-sonnengeoden-kiln',
      title: 'Ein ungeöffnetes Geschenk · Geodenschleiferei',
      question: 'Warum nennt der Schleifer einen Tanz seine einzige offene Rechnung?' },
  ],
} satisfies BiomeHistory
