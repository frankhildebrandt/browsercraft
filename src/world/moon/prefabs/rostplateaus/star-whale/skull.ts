import { Block as B } from '../../../../block-ids'
import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'
import { sculpt } from '../../drawing/sculpt'
import { arc, limb } from '../limbs'
import { NECK, SNOUT, weathered, type Bone } from './skeleton'

const CRANIUM = 14
/** Below this height the walls of the brain case stand upright in the sand. */
const JOWL = 4
const EYE = { x: 6, y: 8, z: 17, radius: 2.6 } as const
/** A constellation of glowing points on the forehead, given as columns and rows. */
const constellation = [[0, 17], [-2, 15], [2, 14], [-4, 12], [3, 11], [0, 12]] as const

const ball = (x: number, y: number, z: number, rx: number, ry: number, rz: number) =>
  (x / rx) ** 2 + (y / ry) ** 2 + (z / rz) ** 2

/** Distance from the middle of the nearer eye socket. */
const fromEye = (x: number, y: number, z: number) => Math.hypot((Math.abs(x) - EYE.x) * .5, y - EYE.y, z - EYE.z)

/** Share of the way from the brain case to the tip of the snout, and the half width of the beak there. */
const beak = (z: number) => {
  const way = (z - CRANIUM) / (SNOUT - CRANIUM)
  return { way, half: 1.8 + 4.6 * (1 - way) ** 1.6 }
}

/** Top of the arched upper jaw: a ridge falls towards the snout and its edges hang lower than the middle. */
function crown(x: number, z: number) {
  const { way, half } = beak(z)
  return 12 - 5 * way ** 1.2 - 2.4 * (Math.abs(x) / half) ** 1.5
}
const PALATE = 2.2

function inSnout(x: number, y: number, z: number) {
  const { way, half } = beak(z)
  return way >= 0 && way <= 1 && Math.abs(x) <= half && y <= crown(x, z) && y > crown(x, z) - PALATE
}

/** A hollow brain case with open sockets and a passage from the mouth to the neck. */
export function skull(p: IslandPrefab, bone: Bone, marrow: number) {
  const surface = weathered(p, bone)
  const stars = new Map<string, number>()
  sculpt(p, [-8, 0, NECK], [8, 14, SNOUT], (x, y, z) => {
    const level = Math.max(y, JOWL)
    const shell = ball(x, level - 7, z - CRANIUM, 7.4, 6.9, 6)
    const passage = Math.abs(x) <= 2 && y >= 1 && y <= 5 - Math.abs(x) * .5
    if (y > 0 && shell <= 1.02 && (fromEye(x, y, z) < EYE.radius || passage)) return B.Air
    if (y > 0 && ball(x, level - 6, z - CRANIUM, 5.6, 6, 4.6) < 1) return B.Air
    if (shell > 1 && !inSnout(x, y, z)) return
    stars.set(`${x},${z}`, y)
    return fromEye(x, y, z) < EYE.radius + 1.1 ? bone.edge : surface(x, y, z)
  })
  for (const [x, z] of constellation) p.cell(x, stars.get(`${x},${z}`)!, z, marrow)
}

/** Two bowed jaw bones frame the way in, with cheekbones and a fringe of baleen above them. */
export function jaws(p: IslandPrefab, bone: Bone, gape: number) {
  const surface = weathered(p, bone)
  for (const side of [-1, 1]) {
    limb(p, arc([side * 7, 4, 10], [side * 11, .8, 20], [side * gape, 1.2, SNOUT + 1]), t => 1.6 - .7 * t, surface)
    limb(p, arc([side * 5, 5, 21], [side * 9, 3, 17], [side * 7, 3, 10]), () => .9, surface)
    for (let z = CRANIUM + 6; z < SNOUT; z++) {
      const x = side * Math.round(beak(z).half - 1), top = Math.floor(crown(x, z) - PALATE)
      p.box(x, top - Math.floor(p.roll(50, x, z) * 3), z, x, top, z, B.OrganFlue)
    }
  }
}
