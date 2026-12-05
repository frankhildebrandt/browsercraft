import { Block as B, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { stoneApproach } from '../entrance-steps'
import { tierHalf, type WellStone } from './pit'

/** Ring of the parapet round the opening, the paved court's reach and the pavilion's depth behind the pit. */
export const COURT = { parapet: tierHalf(0) + 2, reach: tierHalf(0) + 4, front: -tierHalf(0) - 2, back: -tierHalf(0) - 5 } as const

/** The paved court the pit is sunk into, reaching back far enough to carry the pavilion. */
export function wellCourt(p: PrefabBuilder, stone: WellStone) {
  const { reach, back } = COURT
  for (let x = -reach; x <= reach; x++) for (let z = back - 1; z <= reach; z++) p.post(x, 0, z, stone.body)
}

/**
 * A low coping round the opening with a gap on the front axis, a domed kiosk on each corner and the approach.
 * The pavilion takes the place of the coping on the back side.
 */
export function parapet(p: PrefabBuilder, stone: WellStone) {
  const r = COURT.parapet
  for (let a = -r; a <= r; a++) {
    for (const [x, z] of [[a, r], [-r, a], [r, a]]) if (!(z === r && Math.abs(x) <= 1)) p.cell(x, 1, z, stone.trim)
    if (Math.abs(a) > PAVILION.half) p.cell(a, 1, -r, stone.trim)
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) kiosk(p, stone, sx * (r + 1), sz * (r + 1))
  stoneApproach(p, COURT.reach + 1, { tread: stone.stair, footing: stone.body })
}

/** A chhatri: four slender pillars under a slab and a stepped little dome with a finial lamp. */
function kiosk(p: PrefabBuilder, stone: WellStone, cx: number, cz: number) {
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) p.box(cx + dx, 1, cz + dz, cx + dx, 3, cz + dz, stone.trim)
  p.box(cx - 1, 1, cz - 1, cx + 1, 1, cz + 1, stone.trim)
  p.box(cx, 1, cz, cx, 1, cz, stone.body)
  p.box(cx - 1, 4, cz - 1, cx + 1, 4, cz + 1, stone.body)
  for (const [dx, dz] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) p.cell(cx + dx, 5, cz + dz, stone.trim)
  p.cell(cx, 6, cz, B.QuartzLantern)
}

export const PAVILION = { half: 8, storey: 4 } as const

/**
 * The pavilion over the back wall: an open arcade on the ground storey with a vaulted hall behind, a set-back
 * gallery above with its own columns and three kiosks on the roof, all facing down into the well.
 */
export function pavilion(p: PrefabBuilder, stone: WellStone) {
  const { half: w, storey } = PAVILION
  const z0 = COURT.front, z1 = COURT.back
  p.box(-w, 1, z1, w, storey, z0, stone.body)
  p.box(-w + 1, 1, z1 + 1, w - 1, storey - 1, z0, B.Air)
  for (let x = -w; x <= w; x += 2) p.box(x, 1, z0, x, storey - 1, z0, stone.trim)
  for (let x = -w + 1; x < w; x += 2) p.cell(x, storey - 1, z0, stone.body)
  // Upper gallery, set back by one bay behind a coping.
  const y = storey + 1
  for (let x = -w; x <= w; x++) p.cell(x, y, z0, stone.trim)
  p.box(-w, y, z1, w, y + storey - 1, z0 - 1, stone.body)
  p.box(-w + 1, y, z1 + 1, w - 1, y + storey - 2, z0 - 1, B.Air)
  for (let x = -w; x <= w; x += 2) p.box(x, y, z0 - 1, x, y + storey - 2, z0 - 1, stone.trim)
  p.box(-w, y + storey, z1, w, y + storey, z0 - 1, stone.trim)
  for (const x of [-w + 2, 0, w - 2]) {
    p.box(x - 1, y + storey + 1, z0 - 2, x + 1, y + storey + 1, z0 - 2, stone.trim)
    p.cell(x, y + storey + 2, z0 - 2, stone.trim)
    p.cell(x, y + storey + 3, z0 - 2, B.QuartzLantern)
  }
  hall(p, z0, z1)
}

function hall(p: PrefabBuilder, z0: number, z1: number) {
  const back = z1 + 1
  for (const x of [-5, 5]) p.cell(x, 3, z0 - 1, B.HangingLantern)
  p.box(-3, 1, back, 3, 1, back, B.UpholsteredBench)
  p.treasure(6, 1, back, [{ id: Item.SilverIngot, count: 3 }, { id: Item.Opal, count: 1 }, { id: Item.Dewcaps, count: 4 }])
  p.cell(-6, 1, back, B.ScrollCase)
  p.cell(-6, 1, back + 1, B.DiningTable)
  p.workspot('study', -5, back + 1, [-6, back + 1], 1)
}
