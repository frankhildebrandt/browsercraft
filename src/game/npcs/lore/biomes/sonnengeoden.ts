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
      'Der Schleifer legte den Zettel mit dem versprochenen Tanz in sein Lohnbuch. Das liegt heute im Haus der wandernden Stunde. An einem Staubtag ist eine ganze Schicht gestrichen. Sila hat die Stunden am Rand noch einmal eingetragen, in blauer Tinte.',
    ],
  },
  quests: [
    { id: 'q100', prefab: 'regional-sonnengeoden-court',
      title: 'Ein ungeöffnetes Geschenk · Hof der Sonnenlinsen',
      question: 'Was wetteten die beiden Lehrlinge auf die Farbe der Geode?' },
    { id: 'q101', after: 'q100', prefab: 'regional-sonnengeoden-kiln',
      title: 'Ein ungeöffnetes Geschenk · Geodenschleiferei',
      question: 'Warum nennt der Schleifer einen Tanz seine einzige offene Rechnung?' },
    { id: 'q102', prefab: 'shadow-dial', title: 'Silas Lohnbuch',
      question: 'Wovon lebten die Schleifer, wenn im Staub kein Schatten fiel und der Zahlmeister die Schicht strich?' },
  ],
} satisfies BiomeHistory
