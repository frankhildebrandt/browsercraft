import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { frameStorey, type TimberFrame } from './frame'
import { HOUSE } from './house'
import { saddleAlongX, shellHeight, type InnRoof } from './roof'

const x0 = HOUSE.half + 1
/** Extent of the stable wing beside the right gable of the taproom house: two timber fields of three. */
export const WING = { x0, mid: x0 + 4, x1: x0 + 8, back: -4, room: 0, rail: 3 } as const

/** Last column of the outside stair, where it meets the yard. */
export const STAIR_FOOT = WING.x1 + HOUSE.floor

/**
 * A stable open to the yard, with a guest chamber above it. The chamber opens onto a covered gallery
 * that joins the house's upper storey and comes down to the yard by an outside stair.
 */
export function stableGallery(p: PrefabBuilder, { frame, roof }: { frame: TimberFrame; roof: InnRoof }) {
  const { mid, x1, back, room, rail } = WING
  const f = HOUSE.floor
  for (let x = x0; x <= x1; x++) for (let z = back; z <= rail; z++) p.post(x, 0, z, p.palette.stone)
  p.box(x0, 1, back, x1, f - 1, rail, B.Air)
  p.box(x0, 1, back, x1, f - 1, back, p.palette.wood)
  p.box(x1, 1, back, x1, f - 1, rail - 1, p.palette.wood)
  for (const x of [x0, mid, x1]) p.box(x, 1, rail, x, f - 1, rail, frame.timber)
  p.box(x1, 1, back, x1, f - 1, back, frame.timber)
  stalls(p)

  p.box(x0, f, back, x1, f, rail, p.palette.wood)
  p.box(x0, f, rail, x1, f, rail, frame.timber)
  const along = B.OakWindow + p.rotation % 2
  for (const z of [back, room]) {
    frameStorey(p, frame, { from: x0, to: x1, y: f + 1, rows: 3, at: x => [x, z], pane: along, glazed: () => true })
    p.box(x0, f + 4, z, x1, f + 4, z, frame.timber)
  }
  frameStorey(p, frame, { from: back, to: room, y: f + 1, rows: 3, at: z => [x1, z],
    pane: B.OakWindow + (p.rotation + 1) % 2, glazed: () => true })
  p.box(x1, f + 4, back, x1, f + 4, room, frame.timber)
  p.box(x0, f + 1, back + 1, x1 - 1, f + 3, room - 1, B.Air)
  p.box(x0, f + 4, back + 1, x1 - 1, f + 4, room - 1, p.palette.wood)
  p.box(mid + 2, f + 1, room, mid + 2, f + 2, room, B.Air)
  chamber(p, f + 1)

  // Gallery: posts carry the eaves and a rail runs along the yard side. The east end runs on into the stair.
  p.box(x0, f + 1, room + 1, x1, f + 3, rail - 1, B.Air)
  p.box(x0, f + 1, rail, x1, f + 1, rail, B.OakFence)
  for (const x of [x0, mid, x1]) p.box(x, f + 1, rail, x, f + 4, rail, frame.timber)
  p.box(x0, f + 4, rail, x1, f + 4, rail, frame.timber)
  p.cell(mid, f + 3, room + 1, B.HangingLantern)
  outsideStair(p, f)

  const zMin = back - 1, zMax = rail + 1
  saddleAlongX(p, { x0, x1: x1 + 1, zMin, zMax, y: HOUSE.eaves, covering: roof })
  for (let z = back; z <= rail; z++) {
    for (let y = HOUSE.eaves; y <= shellHeight(z, zMin, zMax, HOUSE.eaves); y++) {
      p.cell(x1, y, z, z === Math.floor((zMin + zMax) / 2) ? frame.timber : frame.infill)
    }
  }
}

/** Two stalls with troughs and a hay corner against the back wall. */
function stalls(p: PrefabBuilder) {
  const { mid, x1, back, rail } = WING
  p.box(x0, 0, back + 1, x1 - 1, 0, rail, B.GardenPaving)
  p.box(mid, 1, back + 1, mid, 1, rail - 2, B.OakFence)
  for (const x of [x0 + 1, mid + 1]) p.cell(x, 1, back + 1, B.StonePlanter)
  p.box(x1 - 1, 1, back + 1, x1 - 1, 2, back + 1, B.HayBale)
  p.cell(x1 - 1, 1, back + 2, B.HayBale)
  p.cell(x0, 1, back + 1, B.HayBale)
  p.cell(x0 + 2, 3, back + 1, B.CopperLantern)
  p.workspot('sweep', x0 + 2, rail - 1, [x0 + 2, rail - 2], 1)
}

function chamber(p: PrefabBuilder, y: number) {
  const { mid, x1 } = WING
  p.bed(x1 - 2, y, -2, 1)
  p.cell(x0, y, -3, B.DiningTable)
  p.cell(x0 + 1, y, -3, B.WoodenSeat)
  p.cell(x0, y, -1, B.CeramicJug)
  p.cell(mid, y + 2, -2, B.HangingLantern)
}

/** A two-wide flight continues the gallery eastwards and comes down to the yard. */
function outsideStair(p: PrefabBuilder, f: number) {
  const { x1, room, rail } = WING
  const stair = B.OakStairs + (p.rotation + 1) % 4
  for (let step = 0; step < f; step++) {
    const sx = x1 + 1 + step, y = f - step
    for (let z = room + 1; z < rail; z++) p.post(sx, y - 1, z, p.palette.beam)
    p.box(sx, y, room + 1, sx, y, rail - 1, stair)
    p.box(sx, y + 1, room + 1, sx, y + 3, rail - 1, B.Air)
  }
}
