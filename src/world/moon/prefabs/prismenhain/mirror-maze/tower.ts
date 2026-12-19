import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { pane, Side, turned } from '../../drawing/bearings'
import { sculpt } from '../../drawing/sculpt'
import type { Mineral } from '../minerals'
import { EAST, FRONT, TOWER } from './plan'
import { FRAME, MIRROR, reflection } from './walls'

/** The single flight round the core, clockwise from the door: column, row, height and direction of each tread. */
const treads = [
  [-2, 1, 1, Side.front], [-2, 2, 1],
  [-1, 2, 2, Side.right], [0, 2, 3, Side.right], [1, 2, 4, Side.right], [2, 2, 4],
  [2, 1, 5, Side.back], [2, 0, 6, Side.back], [2, -1, 7, Side.back], [2, -2, 7],
  [1, -2, 8, Side.left], [0, -2, 9, Side.left], [-1, -2, 10, Side.left], [-2, -2, 10],
  [-2, -1, 11, Side.front], [-2, 0, 12, Side.front], [-2, 1, 13, Side.front],
] as const

/** The lookout: a square shaft round a column of light, which shines out through a tall window on each side. */
export function lookout(p: PrefabBuilder, { light }: Mineral) {
  const { half, top } = TOWER
  sculpt(p, [-half, 0, -half], [half, top, half], (x, y, z) => {
    if (Math.max(Math.abs(x), Math.abs(z)) < half) return y ? B.Air : MIRROR
    return reflection(x + z + TOWER.x + TOWER.z, y)
  })
  for (const x of [-half, half]) for (const z of [-half, half]) p.box(x, 0, z, x, top - 1, z, FRAME)
  for (const [x, z] of [[0, half], [half, 0], [0, -half], [-half, 0]]) {
    const dx = x ? 0 : 1, dz = z ? 0 : 1
    p.box(x - dx, 5, z - dz, x + dx, top - 2, z + dz, pane(p, B.ClearBasaltWindow, x !== 0))
  }
  p.box(-half - 1, top, -half - 1, half + 1, top, half + 1, B.IronCasement)
  p.box(-half, top, -half, half, top, half, B.MarbleTiles)
  p.box(-1, 1, -1, 1, top - 1, 1, B.AmethystVault)
  for (const [x, z] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) p.box(x, 3, z, x, top - 1, z, light)
  p.box(-2, top, -2, -2, top, 1, B.Air)
  p.cell(-1, top, -2, B.Air)
  for (const [x, z, y, climb] of treads) p.cell(x, y, z, climb === undefined ? B.MarbleTiles : turned(p, B.MarbleStairs, climb))
  p.box(-half, 1, 0, -half, 3, 0, B.Air)
}

/** A rail, four crystal horns with a light at their tips and a telescope that looks into the paths below. */
export function platform(p: PrefabBuilder, { body, light }: Mineral) {
  const { top, half } = TOWER, edge = half + 1
  p.box(-edge, top + 1, -edge, edge, top + 1, edge, B.IronFence)
  p.box(-half, top + 1, -half, half, top + 1, half, B.Air)
  p.box(-1, top + 1, -1, -1, top + 1, 1, B.IronFence)
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    p.box(x * edge, top - 1, z * edge, x * edge, top + 4, z * edge, body)
    p.cell(x * half, top + 4, z * edge, body)
    p.box(x * half, top + 4, z * half, x * half, top + 6, z * half, body)
    p.cell(x * half, top + 7, z * half, light)
  }
  p.cell(1, top + 1, -half, B.ChartPlinth)
  p.cell(1, top + 2, -half, pane(p, B.TelescopeTube))
  p.cell(half, top + 1, half, B.LeyLight)
}

/** The portal, a mirror in the same dark frame, beside a cluster of crystals, and the paved way to it. */
export function portal(p: PrefabBuilder, { body, facet, light }: Mineral) {
  const z = EAST + 1
  p.box(-1, 0, z, 2, 0, FRONT, B.SlateMosaic)
  for (const [x, height] of [[-2, 9], [3, 9], [-3, 5], [4, 5]]) p.box(x, 0, z, x, height, z + 1, height > 5 ? FRAME : MIRROR)
  p.box(-1, 6, z, 2, 8, z, MIRROR)
  p.box(-2, 9, z, 3, 9, z, FRAME)
  p.box(0, 10, z, 1, 11, z, light)
  p.box(-1, 5, z, 2, 5, z, FRAME)
  for (const x of [-1, 2]) p.cell(x, 4, z, B.HangingLantern)
  for (const [i, [x, dz, height]] of [[-6, 2, 5], [-7, 2, 3], [-6, 3, 4], [-7, 3, 2], [-5, 2, 2]].entries()) {
    p.box(x, 0, z + dz, x, height, z + dz, i % 2 ? facet : body)
  }
  p.access(0, FRONT + 1)
}
