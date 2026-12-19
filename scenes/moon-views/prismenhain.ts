import type { MoonViews } from './moon-views'

export default {
  'mond-auge-im-hain': at => [
    { name: 'linse', eye: at(.8, 17.6, -11), target: at(1.5, 1, 9) },
    { name: 'netzhaut', eye: at(.5, 16.7, -14.5), target: at(0, 17, -23) },
    { name: 'treppe', eye: at(5, 3, 7), target: at(-1, 13, -10) },
    { name: 'nischen', eye: at(1, 8, -6), target: at(4, 1, 18) },
    { name: 'ankunft', eye: at(0, 3.5, 33.5), target: at(0, 13, -10) },
    { name: 'allee', eye: at(0, 2.7, 55), target: at(0, 14, -10) },
  ],
  'mond-geodenhaus': at => [
    { name: 'stube', eye: at(-9, 5.8, -2), target: at(-3, 5, -10) },
    { name: 'schlafboden', eye: at(-3, 10.6, -8.6), target: at(-8, 9.6, -15) },
    { name: 'bad', eye: at(4, 8, 13), target: at(12, 3, 6) },
    { name: 'schnittflaeche', eye: at(2, 7, 18), target: at(-5, 8, -3) },
    { name: 'riss', eye: at(-18, 14, -29), target: at(-8, 8, -10) },
  ],
  'mond-spiegellabyrinth': at => [
    { name: 'turm', eye: at(6.6, 15.7, 15.8), target: at(0, 3, -1) },
    { name: 'eingang', eye: at(-1, 3.2, 29), target: at(3, 6, 10) },
    { name: 'herz', eye: at(4.2, 2.7, 4.2), target: at(-1, 5, -1) },
    { name: 'gang', eye: at(-6, 2.7, -11.5), target: at(3, 2.4, -11.5) },
    { name: 'spiegel', eye: at(-15, 4, 20), target: at(-4, 3, 4) },
    { name: 'plan', eye: at(.5, 30, 17), target: at(.5, 0, 0) },
    { name: 'wendeltreppe', eye: at(10, 6.6, 21), target: at(9.8, 8.6, 16) },
  ],
  'mond-klangprisma': at => [
    { name: 'nah', eye: at(3, 3.5, 15), target: at(0, 7.5, 0) },
  ],
} satisfies MoonViews
