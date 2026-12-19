import { Block as B } from '../../../../block-ids'
import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'
import { column, eachColumn } from '../../drawing/sculpt'
import { facet, NEEDLE, outerRadius } from './plan'

/** Ice from the dark foot up to the snow-white tip, each course with the height where it begins. */
const courses = [[66, B.Snow], [46, B.Ice], [24, B.Rimeglass], [0, B.StormCopper]] as const
const PHRASE = 13

/** A voice glows in two colours, a bright middle and the fringe in which it fades. Warm light would dye the blue hall
 * green, so the middle has its own colour behind the outermost layer. */
export interface Voice { readonly heart: number; readonly fringe: number; readonly within: number }

/** The lit half-width of a frozen voice: phrases of swelling syllables with silence between them. */
function loudness(p: IslandPrefab, panel: number, y: number) {
  const phrase = Math.floor((y + panel * 5) / PHRASE), beat = (y + panel * 5) % PHRASE
  if (beat < 2 || p.roll(20 + phrase, panel) < .16) return -1
  return Math.sin((beat - 1) / (PHRASE - 1) * Math.PI) * (.7 + 2.4 * p.roll(40 + y, panel))
}

/** Reach of a rib beyond the wall: a buttress at the foot and a fin that swells past the balconies without a break. */
function ribReach(y: number) {
  const buttress = 3.2 * Math.max(0, 1 - y / 22) ** 2, fin = 2.6 * Math.max(0, 1 - Math.abs(y - NEEDLE.gallery) / 11)
  return (y < NEEDLE.spire ? 1.2 : .8) + buttress + fin
}

/** The hollow needle with eight ribs and one frozen voice in every wall between them. A broken one ends ragged. */
export function needle(p: IslandPrefab, { heart, fringe, within }: Voice, rib: number, broken: boolean) {
  const half = Math.ceil(NEEDLE.foot + ribReach(0))
  eachColumn(half, (x, z) => {
    const { radius, panel, across, toRib } = facet(x, z)
    const top = broken ? NEEDLE.fracture + Math.round(p.roll(9, x, z) * 3 - x * 1.4) : NEEDLE.tip
    column(p, x, z, 1, top, y => {
      const outer = outerRadius(y), shell = y >= NEEDLE.spire ? outer - 1.5 : NEEDLE.room
      if (toRib < (y < NEEDLE.spire ? .8 : .5) && radius <= outer + ribReach(y) && radius > shell + .5) return rib
      if (radius > outer) return
      if (radius <= shell) return B.Air
      const beyond = loudness(p, panel, y) - Math.abs(across)
      if (beyond >= 0) return beyond < 1 && Math.abs(across) >= .5 ? fringe : radius > Math.max(shell, outer - 2) + 1 ? heart : within
      const weathered = y + Math.round(p.roll(3, x, z) * 5)
      return courses.find(([from]) => weathered >= from)![1]
    })
  })
  if (!broken) p.box(0, NEEDLE.tip - 3, 0, 0, NEEDLE.tip + 1, 0, heart)
}

/** Free-standing pinnacles on the ribs round the spire, no two of the same height. */
export function pinnacles(p: IslandPrefab, rib: number) {
  const reach = NEEDLE.neck + .6
  for (let i = 0; i < 8; i++) {
    const bearing = (i + .5) * Math.PI / 4, top = NEEDLE.spire + 5 + Math.round(p.roll(5, i) * 8)
    const x = Math.round(Math.sin(bearing) * reach), z = Math.round(Math.cos(bearing) * reach)
    const inward = Math.abs(x) > Math.abs(z) ? [Math.sign(x), 0] : [0, Math.sign(z)]
    p.box(x, NEEDLE.gallery + 1, z, x, top - 3, z, rib)
    p.box(x, top - 2, z, x, top, z, B.Snow)
    p.box(x - inward[0], NEEDLE.spire, z - inward[1], x - inward[0], top - 5, z - inward[1], rib)
  }
}
