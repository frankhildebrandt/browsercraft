import type { MoonViews } from './moon-views'

export default {
  'mond-risschmiede': (at, site) => {
    const floor = site.chests[0].at[1] - site.y
    return [
      { name: 'steg', eye: at(0, 3, 15), target: at(-1, 5, 0) },
      { name: 'deck', eye: at(3, 3, 8), target: at(-6, 5, -2) },
      { name: 'tiefe', eye: at(14, -6, 1), target: at(0, -7, 0) },
      { name: 'galerie', eye: at(-6, floor + 4, 3), target: at(-11, floor + 4.5, 0) },
      { name: 'himmel', eye: at(34, 8, 26), target: at(0, 11, 0) },
      { name: 'glut', eye: at(14, -6, 3), target: at(-1, -2, -1) },
    ]
  },
  'mond-waermefaenger': at => [
    { name: 'halle', eye: at(-3.5, 3, 1.5), target: at(4, 2.6, -3) },
    { name: 'leitstand', eye: at(7, 7, 6.5), target: at(2, 5.5, 10) },
    { name: 'ankunft', eye: at(-8, 7, -32), target: at(0, 7, 0) },
    { name: 'bohrung', eye: at(-21, 8, 18), target: at(-13, -2, 9) },
    { name: 'himmel', eye: at(-20, 10, 24), target: at(1, 7, 0) },
  ],
  'mond-glasgarten': at => [
    { name: 'weg', eye: at(1, 3, 20), target: at(-1, 7, 4) },
    { name: 'ofen', eye: at(1, 3, 5), target: at(-1, 2.5, -1) },
    { name: 'himmel', eye: at(-14, 3, 32), target: at(0, 10, 0) },
  ],
  'mond-gluthueter': at => [
    { name: 'feuer', eye: at(1, 3, 16), target: at(0.5, 6, -1) },
    { name: 'ruecken', eye: at(-9, 5, -25), target: at(0, 5, -2) },
    { name: 'himmel', eye: at(-22, 4, 23), target: at(0, 7, 0) },
  ],
} satisfies MoonViews
