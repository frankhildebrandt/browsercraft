import { Block as B } from '../../../../block-ids'
import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'
import { sculpt } from '../../drawing/sculpt'
import { arc, limb } from '../limbs'
import { TAIL, spine, weathered, type Bone } from './skeleton'

/** Shoulder blade, upper arm and four long fingers on each side, half covered by sand. */
export function flippers(p: IslandPrefab, bone: Bone) {
  const surface = weathered(p, bone)
  for (const side of [-1, 1]) {
    for (const z of [3, 5, 7]) limb(p, arc([side * 9, 8 - Math.abs(5 - z), z], [side * 11, 6, 5], [side * 11, 3, 5]), () => .7, surface)
    limb(p, arc([side * 11, 3, 5], [side * 13, 3, 4], [side * 13, 1, 2]), () => 1.3, surface)
    for (const [finger, reach] of [7, 10, 9, 6].entries()) {
      const x = side * (12 + finger * 1.6)
      limb(p, arc([side * 13, 1.2, 2], [x, 2.4 + p.roll(40 + finger) * 1.5, 0], [x - side * 2, 0, 1 - reach]),
        t => .9 - .4 * t, surface)
    }
  }
}

/** The fluke tilts: one lobe fans up into the sky, the other one has sunk into the sand. */
export function fluke(p: IslandPrefab, bone: Bone, sway: number) {
  const [x, y] = spine(TAIL, sway)
  for (const lobe of [-1, 1]) for (let ray = 0; ray < 5; ray++) {
    const raised = lobe === sway
    const reach = raised ? 9 - ray * 1.4 : 8 - ray * 1.3
    const tip = raised ? 13 - ray * 1.2 : 1.6 - ray * .4
    limb(p, arc([x, y, TAIL], [x + lobe * reach * .7, raised ? 2 : 3, TAIL - 2 - ray * .6], [x + lobe * reach, tip, TAIL - 2 - ray * 1.1]),
      t => 1.1 - .5 * t, weathered(p, bone))
  }
}

/** Red sand has blown against the side the body leans to and over the sunken lobe of the fluke. */
export function drifts(p: IslandPrefab, sway: number) {
  const dunes = [[sway * 5 - sway * 8, TAIL - 1, 5, 2.6], [-sway * 13, -5, 6, 3.4], [sway * 11, 13, 5, 2.8], [-sway * 9, 20, 4, 2.2]]
  sculpt(p, [-16, 1, TAIL - 6], [16, 3, 26], (x, y, z) =>
    dunes.some(([cx, cz, reach, height]) => y <= height * (1 - ((x - cx) ** 2 + ((z - cz) * .7) ** 2) / reach ** 2) + p.roll(60, x, z) * .5 - .2)
      ? B.RedSand : undefined)
}
