import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { YARD } from './mound'
import { reed, thatchRise, thatchRoof } from './thatch'

/** Outer walls of the long house; the ridge runs along X above `ridge`, the loft lies on row `beams`. */
export const LONGHOUSE = { x0: -10, x1: 8, back: -10, front: -2, ridge: -6, beams: YARD + 3, parlour: -3, stable: 4 } as const

const { x0, x1, back, front, ridge, beams, parlour, stable } = LONGHOUSE
const half = front - ridge
const eaves = beams + 1

/**
 * An Uthland Frisian long house: thin brick walls around two rows of driftwood posts that carry the loft and the
 * reed roof. Parlour, kitchen and stable lie in one row behind the door under the pointed gable.
 */
export function longhouse(p: PrefabBuilder, { wall }: { wall: number }) {
  p.box(x0, YARD - 1, back, x1, YARD - 1, front, B.Brick)
  p.box(x0, YARD, back, x1, beams, front, wall)
  p.box(x0 + 1, YARD, back + 1, x1 - 1, beams - 1, front - 1, B.Air)
  p.box(x0 + 1, beams, back + 1, x1 - 1, beams, front - 1, p.palette.wood)
  p.place(thatchRoof, [0, 0, ridge], { half, z0: -x1, z1: -x0, y: eaves, wall }, 1)
  // The post rows stand free of the walls, so the roof stays up when a flood takes the masonry.
  for (const x of [x0 + 3, parlour, 0, stable, x1 - 1]) for (const z of [back + 2, front - 2]) {
    if (x === 0 && z === front - 2) continue
    p.box(x, YARD, z, x, beams - 1, z, B.Driftwood)
  }
  for (const z of [back + 2, front - 2]) p.box(x0 + 1, beams, z, x1 - 1, beams, z, B.Driftwood)

  const along = B.WhiteCasement + p.rotation % 2, across = B.WhiteCasement + (p.rotation + 1) % 2
  for (const z of [back, front]) for (const x of [-8, -5, 3, 6]) {
    if (z === front || x < 0) p.box(x, YARD + 1, z, x, YARD + 2, z, along)
  }
  for (const x of [x0, x1]) {
    p.box(x, YARD + 1, ridge, x, YARD + 2, ridge, across)
    p.box(x, eaves, ridge, x, eaves + 1, ridge, across)
  }
  pointedGable(p, wall, along)
  p.box(0, YARD, front, 0, YARD + 1, front, B.Air)
  p.cell(0, YARD + 2, front, B.Driftwood)
  frisianRooms(p)
  hayloft(p)
}

/** The pointed gable over the door: an upper front with a light for the loft under its own reed saddle. */
function pointedGable(p: PrefabBuilder, wall: number, pane: number) {
  const width = 2, crest = eaves + 3
  p.box(-width, beams - 1, front + 1, width, beams, front + 1, B.Air)
  for (let x = -width - 1; x <= width + 1; x++) {
    const surface = crest + thatchRise(x, 0)
    for (let z = front + 1; z > ridge; z--) {
      if (z <= front && eaves + front - z >= surface) break
      p.box(x, eaves, z, x, surface - 2, z, z === front ? wall : B.Air)
      p.cell(x, surface - 1, z, B.HayBale)
      p.cell(x, surface, z, reed(p, x))
    }
  }
  p.box(0, eaves, front, 0, eaves + 1, front, pane)
  p.cell(0, eaves + 1, front + 1, B.HangingLantern)
}

/** Tiled parlour on the left, the hearth kitchen behind the door and the stable on the right. */
function frisianRooms(p: PrefabBuilder) {
  const floor = YARD - 1, passage = ridge + 1
  p.box(x0 + 1, floor, back + 1, parlour - 1, floor, front - 1, B.OakParquet)
  p.box(stable + 1, floor, back + 1, x1 - 1, floor, front - 1, B.AmberClay)
  p.box(parlour, YARD, back + 1, parlour, beams - 1, front - 1, B.DelftTile)
  p.box(stable, YARD, back + 1, stable, beams - 1, front - 1, B.WoodPaneling)
  for (const x of [parlour, stable]) p.box(x, YARD, passage, x, YARD + 1, passage, B.Air)

  p.box(x0 + 1, YARD, back + 1, x0 + 1, YARD, ridge, B.UpholsteredBench)
  p.cell(x0 + 2, YARD, ridge - 1, B.DiningTable)
  p.cell(x0 + 2, YARD + 1, ridge - 1, B.CeramicJug)
  p.cell(x0 + 3, YARD, ridge - 1, B.WoodenSeat)
  p.bed(x0 + 2, YARD, front - 1, 1)
  p.box(parlour - 1, YARD, back + 1, parlour - 1, YARD + 1, back + 1, B.Bookcase)
  p.cell(x0 + 4, beams - 1, ridge, B.HangingLantern)
  p.workspot('sweep', x0 + 5, ridge + 1, [x0 + 3, ridge + 1], YARD)

  const hearth = 1
  p.box(hearth - 1, YARD, back + 1, hearth + 1, beams - 1, back + 1, B.CutStone)
  p.cell(hearth, YARD - 1, back + 2, B.CutStone)
  p.cell(hearth, YARD, back + 2, B.Campfire)
  p.cell(hearth + 1, YARD, back + 2, B.SplitFirewood + p.rotation % 2)
  p.box(hearth, beams - 1, back + 2, hearth, eaves + half + 1, back + 2, B.Brick)
  p.cell(parlour + 1, YARD, back + 1, B.CeramicJug)
  p.cell(stable - 1, YARD, front - 1, B.DiningTable)
  p.cell(stable - 1, YARD + 1, front - 1, B.PotionBottles)
  p.cell(0, beams - 1, ridge, B.HangingLantern)

  p.cell(x1 - 1, YARD, back + 1, B.HayBale)
  p.box(stable + 1, YARD, front - 1, x1 - 2, YARD, front - 1, B.StonePlanter)
  p.cell(x1 - 1, beams - 1, ridge, B.HangingLantern)
}

/** Reach the hay under the ridge by a ladder on the stable partition. */
function hayloft(p: PrefabBuilder) {
  p.box(stable + 1, YARD, ridge, stable + 1, beams, ridge, B.OakLadder + (p.rotation + 1) % 4)
  p.box(x0 + 2, eaves, ridge, x0 + 4, eaves, ridge, B.HayBale)
  p.box(x0 + 1, eaves, ridge - 1, x0 + 5, eaves, ridge - 1, B.HayBale)
  p.cell(x0 + 2, eaves + 1, ridge - 1, B.HayBale)
  p.box(stable - 2, eaves, ridge - 1, x1 - 1, eaves, ridge - 1, B.HayBale)
  p.cell(stable - 3, eaves, ridge + 1, B.RopeCoil)
  p.cell(-2, eaves + half - 2, ridge, B.HangingLantern)
}
