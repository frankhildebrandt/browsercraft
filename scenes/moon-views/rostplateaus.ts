import { orbits, seat } from '../../src/world/moon/prefabs/rostplateaus/planet-clock/plan'
import type { MoonViews } from './moon-views'

export default {
  'mond-sternwal': at => {
    const [x, y, z] = at(-1, 14, 13)
    return [
      { name: 'maul', eye: at(9, 4, 34), target: at(0, 6, 18) },
      { name: 'herz', eye: at(1, 3, 10), target: at(0, 7, 0) },
      { name: 'schiff', eye: at(3, 3, -13), target: at(0, 7, 6) },
      { name: 'flanke', eye: at(31, 13, -2), target: at(0, 7, 2) },
      { name: 'stirn', eye: [x, y + 2, z + 5], target: [x, y + 6, z - 20] },
      { name: 'schaedel', eye: at(0, 3, 19), target: at(2, 6, 11) },
    ]
  },
  'mond-planetenuhr': (at, site) => [
    { name: 'erde', eye: at(...seat({ reach: 34, height: 12 }, site.roll(1) * Math.PI * 2 + .35)), target: at(...seat(orbits.earth, site.roll(1) * Math.PI * 2)) },
    { name: 'hof', eye: at(...seat({ reach: 19, height: 7 }, site.roll(1) * Math.PI * 2 + 2.3)), target: at(0, 16, 0) },
    { name: 'werk', eye: at(3, -3.5, 2), target: at(4, -3.2, -6) },
    { name: 'treppe', eye: at(5, 5, 27), target: at(0, 1, 10) },
    { name: 'weit', eye: at(30, 24, 26), target: at(0, 14, 0) },
  ],
  'mond-erzkriecher': at => [
    { name: 'abgrund', eye: at(-26, 4, 40), target: at(0, 7, 12) },
    { name: 'seite', eye: at(-30, 18, 20), target: at(0, 6, 8) },
    { name: 'rampe', eye: at(6, 5, -20), target: at(0, 8, -6) },
    { name: 'maschine', eye: at(2, 9, -7), target: at(-2, 7, 2) },
    { name: 'kabine', eye: at(-3, 11, 11), target: at(1, 9, 20) },
    { name: 'koje', eye: at(1, 14, 2), target: at(-4, 11, -5) },
    { name: 'steg', eye: at(0, 5, 15), target: at(0, 2, 30) },
  ],
  'mond-rostbogen': at => [
    { name: 'zeichen', eye: at(4, 3, 11), target: at(-1, 4, 0) },
    { name: 'fern', eye: at(-12, 5, 17), target: at(0, 7, 0) },
  ],
} satisfies MoonViews
