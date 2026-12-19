import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'
import { arc, limb } from '../limbs'
import { NECK, TAIL, spine, spineColumn, weathered, type Bone } from './skeleton'

const SPACING = 4
/** Half widths of the nave at each pair of ribs from the neck backwards. */
const girth = [8.5, 10.5, 10.5, 9.5, 7.5, 5.5]
const FIRST_RIB = NECK - 2
const LAST_RIB = FIRST_RIB - SPACING * (girth.length - 1)

/** Vertebrae with swept processes along the whole back, small towards the tail. Some glow from below. */
export function backbone(p: IslandPrefab, bone: Bone, marrow: number, sway: number) {
  limb(p, t => spine(NECK + 2 + t * (TAIL - NECK - 2), sway), t => 1 - t * .4, () => bone.stained)
  for (let z = FIRST_RIB; z >= TAIL; z -= SPACING) {
    const [x, y] = spine(z, sway)
    const chest = z >= LAST_RIB, rise = chest ? 4.5 + p.roll(20, z) * 1.5 : 2.5
    limb(p, t => spine(z + .5 - t, sway), () => chest ? 1.8 : 1.5, weathered(p, bone))
    limb(p, arc([x, y + 1, z], [x, y + rise * .8, z], [x, y + rise, z - 3]), t => 1 - .6 * t, () => bone.edge)
    if (chest && z !== FIRST_RIB) p.cell(spineColumn(z, sway), Math.round(y) - 2, z, marrow)
  }
}

/** One rib leaves the spine, swells outwards and ends in the sand; broken ones stop halfway down. */
function rib(p: IslandPrefab, bone: Bone, sway: number, z: number, side: number, half: number, length: number) {
  const [sx, sy] = spine(z, sway)
  const middle = sy * .42
  const sweep = Math.PI / 2 + Math.asin(Math.min(1, (middle + 1) / (sy - middle)))
  limb(p, t => {
    const way = t * length, angle = Math.PI / 2 - sweep * way
    return [sx + side * half * Math.cos(angle), middle + (sy - middle) * Math.sin(angle), z - 3 * way ** 1.6]
  }, t => 1 - .35 * t, weathered(p, bone))
}

/** Pairs of ribs form the nave; storms have snapped a few and left the ends lying outside. */
export function ribcage(p: IslandPrefab, bone: Bone, sway: number, losses: number) {
  for (const [i, half] of girth.entries()) for (const side of [-1, 1]) {
    const z = FIRST_RIB - i * SPACING, broken = p.roll(30 + side, z) < losses
    rib(p, bone, sway, z, side, half, broken ? .38 + p.roll(33 + side, z) * .2 : 1)
    if (!broken) continue
    const x = spine(z, sway)[0] + side * (half + 1)
    limb(p, arc([x, .4, z + 2], [x + side * 2, 1.6, z], [x + side, .4, z - 3]), () => .7, weathered(p, bone))
  }
}
