import type { Vec3 } from '../../src/world/grid'
import type { IslandPrefab } from '../../src/world/prefabs/island/island-prefab'
import type { LocalPoint, MoonViews } from './moon-views'

/** A camera south-east of a site, so that the Earth stands behind it. */
const southOf = ({ x, y, z }: IslandPrefab, distance: number, rise: number): Vec3 =>
  [x + distance * .6, y + rise, z + distance * .8]

/** A camera that looks north into the bowl through one of the three gaps between its ribs, so that none blocks the view. */
const betweenRibs = (at: LocalPoint, distance: number, height: number): Vec3 =>
  [0, 1, 2].map(gap => gap / 3 * Math.PI * 2)
    .map(angle => at(Math.round(distance * Math.sin(angle)), height, Math.round(distance * Math.cos(angle))))
    .reduce((best, eye) => eye[2] > best[2] ? eye : best)

export default {
  'mond-ohr-der-stille': at => [
    { name: 'tor', eye: at(0, 15, 23), target: at(0, 11, 0) },
    { name: 'buehne', eye: at(3, 3, 4), target: at(-2, 14, -6) },
    { name: 'portal', eye: at(-2, 3, 4), target: at(0, 2, -7) },
    { name: 'kammer', eye: at(4, -6, -5), target: at(-1, -7.5, 1) },
    { name: 'erde', eye: betweenRibs(at, 42, 27), target: at(0, 20, 0) },
  ],
  'mond-wanderstern-wrack': (at, site) => [
    { name: 'erde', eye: southOf(site, 30, 14), target: at(0, 5, 0) },
    { name: 'bruch', eye: at(0, 4, 13), target: at(0, 4, 0) },
    { name: 'frachtraum', eye: at(-2, 5.5, 0), target: at(-14, 8, -2) },
    { name: 'cockpit', eye: at(9, 5, 2), target: at(14, 4, 4) },
    { name: 'lager', eye: at(8, 3, 17), target: at(12, 3, 9) },
    { name: 'liegestuhl', eye: at(5, 11.5, 7), target: at(7.5, 9.6, 2.5) },
  ],
  'mond-heimwehgarten': (at, site) => [
    { name: 'erde', eye: southOf(site, 18, 7), target: at(0, 7, 0) },
    { name: 'bank', eye: at(5, 3, 5.5), target: at(-2, 3.5, -3) },
    { name: 'schleuse', eye: at(5, 5, 17), target: at(-1, 4, 0) },
  ],
  'mond-messpunkt': (at, site) => [
    { name: 'erde', eye: southOf(site, 14, 5), target: at(0, 4, 0) },
    { name: 'nah', eye: at(2, 6, 10), target: at(0, 4.5, -2) },
  ],
} satisfies MoonViews
