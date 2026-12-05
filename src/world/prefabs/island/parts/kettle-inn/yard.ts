import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { STAIR_FOOT, WING } from './gallery'
import { HOUSE } from './house'

/** Depth of the paved coaching yard in front of the house and the stable. */
export const YARD = { west: -HOUSE.half - 1, east: STAIR_FOOT + 1, front: 12 } as const

/**
 * Pave the yard, set the draw well to one side, put out tables under the jetty and hang the kettle sign.
 * The public approach meets the yard on the house's axis.
 */
export function coachingYard(p: PrefabBuilder, { well }: { well: -1 | 1 }) {
  const { west, east, front } = YARD
  for (let x = west; x <= east; x++) {
    // In front of the stable the yard starts at its open side, beside the stair at the gallery's end.
    const start = x > WING.x1 ? WING.room + 1 : x >= WING.x0 ? WING.rail + 1 : HOUSE.ground + 1
    for (let z = start; z <= front; z++) {
      p.post(x, -1, z, p.palette.stone)
      p.cell(x, 0, z, B.GardenPaving)
    }
  }
  for (let x = west; x <= east; x++) p.post(x, 0, front, B.CutStone)
  p.box(-1, 0, HOUSE.ground + 1, 1, 0, front, B.CutStone)
  drawWell(p, well < 0 ? -4 : 12, 9)
  for (const x of well < 0 ? [5, 10] : [-5, 5]) {
    p.cell(x, 1, 9, B.DiningTable)
    p.cell(x - 1, 1, 9, B.WoodenSeat)
    p.cell(x + 1, 1, 9, B.WoodenSeat)
  }
  kettleSign(p, 4)
  for (const x of [-2, 2]) p.cell(x, 3, HOUSE.ground + 1, B.CopperLantern)
  p.cell(WING.x0 + 1, 1, HOUSE.ground + 1, B.FreightCrate)
  p.box(WING.x0 + 3, 1, HOUSE.ground + 1, WING.x0 + 5, 1, HOUSE.ground + 1, B.OakFence)
  approachSteps(p, front + 1)
}

/** Stone treads lead down from the yard's kerb until the middle lane meets the terrain. */
function approachSteps(p: PrefabBuilder, start: number) {
  const tread = B.StoneStairs + (p.rotation + 2) % 4
  for (let drop = 0; drop <= 8; drop++) {
    const z = start + drop
    const ground = p.ground(0, z)
    if (ground >= -drop) {
      if (ground <= 1 - drop) p.access(0, z)
      return
    }
    for (const x of [-1, 0, 1]) p.post(x, -drop - 1, z, B.CutStone)
    p.box(-1, -drop, z, 1, -drop, z, tread)
    p.box(-1, 1 - drop, z, 1, 3 - drop, z, B.Air)
  }
}

/** A curbed shaft with water at the bottom, two posts, a windlass beam and a little tiled hood. */
function drawWell(p: PrefabBuilder, x: number, z: number) {
  p.box(x - 1, -3, z - 1, x + 1, 0, z + 1, B.CutStone)
  p.box(x, -2, z, x, 0, z, B.Water)
  p.box(x - 1, 1, z - 1, x + 1, 1, z + 1, B.CutStone)
  p.cell(x, 1, z, B.Air)
  for (const side of [-1, 1]) p.box(x + side, 2, z, x + side, 3, z, B.OakFence)
  p.box(x - 1, 4, z, x + 1, 4, z, B.TarredTimber)
  p.cell(x, 3, z, B.RopeCoil)
  for (const dz of [-1, 1]) p.box(x - 1, 5, z + dz, x + 1, 5, z + dz, B.ClayRoof + (p.rotation + (dz < 0 ? 0 : 2)) % 4)
  p.box(x - 1, 5, z, x + 1, 5, z, B.ClayRoofTile)
  p.box(x - 1, 6, z, x + 1, 6, z, B.TileRidge + p.rotation % 4)
}

/** A timber arm from the jettied storey carries a copper sheet and a lamp under it. */
function kettleSign(p: PrefabBuilder, x: number) {
  const z = HOUSE.upper + 1
  p.box(x, HOUSE.floor + 3, z, x, HOUSE.floor + 3, z + 1, B.TarredTimber)
  p.cell(x, HOUSE.floor + 2, z + 1, B.IronFence)
  p.cell(x, HOUSE.floor + 1, z + 1, B.CopperPanel)
  p.cell(x, HOUSE.floor, z + 1, B.CopperLantern)
}
