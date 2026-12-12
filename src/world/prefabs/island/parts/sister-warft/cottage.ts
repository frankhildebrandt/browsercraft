import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { YARD } from './mound'
import { thatchRoof } from './thatch'

const half = 3

/** The cottage of the sister: one room open to the rafters, its gable to the steps and its door at +X to the pond. */
export function cottage(p: PrefabBuilder, { wall }: { wall: number }) {
  const eaves = YARD + 3
  p.box(-half, YARD - 1, -half, half, YARD - 1, half, B.OakParquet)
  p.box(-half, YARD, -half, half, eaves - 1, half, wall)
  p.box(-half + 1, YARD, -half + 1, half - 1, eaves - 1, half - 1, B.Air)
  thatchRoof(p, { half, z0: -half, z1: half, y: eaves, wall })
  p.box(half, YARD, 0, half, YARD + 1, 0, B.Air)
  // The low eaves are trimmed over the door so that nobody has to stoop.
  p.box(half + 1, eaves - 2, -1, half + 1, eaves - 2, 1, B.Air)
  const along = B.WhiteCasement + p.rotation % 2, across = B.WhiteCasement + (p.rotation + 1) % 2
  for (const z of [-half, half]) {
    for (const x of [-1, 1]) p.box(x, YARD + 1, z, x, YARD + 2, z, along)
    p.cell(0, eaves + 1, z, along)
  }
  p.box(-half, YARD + 1, 0, -half, YARD + 2, 0, across)

  p.bed(-2, YARD, 1, 2)
  // Her trunk still stands where the messenger set it down.
  p.cell(-2, YARD, 2, B.SteamerTrunk)
  p.cell(0, YARD, -2, B.DiningTable)
  p.cell(1, YARD, -2, B.WoodenSeat)
  p.cell(0, YARD + 1, -2, B.CeramicJug)
  p.cell(2, YARD, 2, B.Bookcase)
  p.cell(0, YARD, 2, B.WoodenSeat)
  p.cell(0, eaves + half - 2, 0, B.HangingLantern)
}
