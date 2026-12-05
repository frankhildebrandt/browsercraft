import { Block as B, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { framePosts, frameStorey, type TimberFrame } from './frame'
import { saddleAlongX, shellHeight, type InnRoof } from './roof'

/** Half-widths of the stone ground storey and the jettied timber storey above it. */
export const HOUSE = { half: 8, ground: 4, upper: 5, floor: 5, eaves: 10 } as const

export interface InnStyle {
  readonly frame: TimberFrame
  readonly roof: InnRoof
}

/**
 * The taproom house: a masonry ground storey with an arched door, a timber storey jettied out over the
 * street and the yard, and a steep saddle roof with a chimney rising from the hearth.
 */
export function innHouse(p: PrefabBuilder, style: InnStyle) {
  const { half: w, ground: g, upper: u, floor: f, eaves } = HOUSE
  groundStorey(p, w, g)
  // The joists run through the walls and show as beam heads under the jetty.
  p.box(-w, f, -u, w, f, u, p.palette.wood)
  const posts = framePosts(-w, w)
  for (const x of posts) p.box(x, f, -u, x, f, u, style.frame.timber)
  for (const z of [-u, u]) {
    p.box(-w, f, z, w, f, z, style.frame.timber)
    for (const x of posts) p.cell(x, f - 1, z, style.frame.timber)
  }
  upperStorey(p, style.frame, w, u, f)
  p.box(-w + 1, f + 4, -u + 1, w - 1, f + 4, u - 1, p.palette.wood)
  saddleAlongX(p, { x0: -w - 1, x1: w + 1, zMin: -u - 1, zMax: u + 1, y: eaves, covering: style.roof })
  for (const x of [-w, w]) gable(p, style.frame, x, u, eaves)
  stairwell(p, f)
  taproom(p)
  guestRooms(p, f)
  chimney(p, -w + 1, 1, eaves + u + 3)
}

function groundStorey(p: PrefabBuilder, w: number, g: number) {
  for (let x = -w; x <= w; x++) for (let z = -g; z <= g; z++) p.post(x, 0, z, p.palette.stone)
  p.box(-w, 1, -g, w, 4, g, p.palette.stone)
  for (const x of [-w, w]) for (const z of [-g, g]) p.box(x, 1, z, x, 4, z, B.SandstoneAshlar)
  p.box(-w + 1, 1, -g + 1, w - 1, 4, g - 1, B.Air)
  p.box(-w + 1, 0, -g + 1, w - 1, 0, g - 1, B.OakParquet)
  const along = B.OakWindow + p.rotation % 2, across = B.OakWindow + (p.rotation + 1) % 2
  for (const x of [-6, -3, 3, 6]) p.box(x, 2, g, x, 3, g, along)
  for (const x of [3, 6]) p.box(x, 2, -g, x, 3, -g, along)
  for (const z of [-2, 2]) p.box(w, 2, z, w, 3, z, across)
  p.box(-w, 2, -2, -w, 3, -2, across)
  // A round-headed doorway with a keystone, and a worn sill in front of it.
  p.box(-1, 1, g, 1, 2, g, B.Air)
  p.cell(0, 3, g, B.Air)
  p.cell(0, 4, g, B.CarvedKeystone)
  for (const x of [-1, 0, 1]) p.post(x, 0, g + 1, B.CutStone)
}

function upperStorey(p: PrefabBuilder, frame: TimberFrame, w: number, u: number, f: number) {
  const along = B.OakWindow + p.rotation % 2, across = B.OakWindow + (p.rotation + 1) % 2
  for (const z of [-u, u]) {
    frameStorey(p, frame, { from: -w, to: w, y: f + 1, rows: 3, at: x => [x, z], pane: along,
      glazed: (field, fields) => z > 0 || field === 0 || field === fields - 1 })
  }
  for (const x of [-w, w]) {
    frameStorey(p, frame, { from: -u, to: u, y: f + 1, rows: 3, at: z => [x, z], pane: across,
      glazed: (field, fields) => field === 0 || (x < 0 && field === fields - 1) })
  }
  for (const z of [-u, u]) p.box(-w, f + 4, z, w, f + 4, z, frame.timber)
  for (const x of [-w, w]) p.box(x, f + 4, -u, x, f + 4, u, frame.timber)
  p.box(-w + 1, f + 1, -u + 1, w - 1, f + 3, u - 1, B.Air)
  // The guest wing's gallery opens from the right gable.
  p.box(w, f + 1, 1, w, f + 2, 1, B.Air)
}

/** Close a gable under the roof shell with plaster, a king post, a collar beam and one attic light. */
function gable(p: PrefabBuilder, frame: TimberFrame, x: number, u: number, eaves: number) {
  const zMin = -u - 1, zMax = u + 1
  for (let z = -u; z <= u; z++) {
    const top = shellHeight(z, zMin, zMax, eaves)
    for (let y = eaves; y <= top; y++) {
      const beam = z === 0 || y === eaves + 2 || Math.abs(z) === y - eaves + 1
      p.cell(x, y, z, beam ? frame.timber : frame.infill)
    }
  }
  for (const z of [-2, 2]) p.cell(x, eaves + 3, z, B.OakWindow + (p.rotation + 1) % 2)
}

/** A two-wide flight against the rear wall, rising west to a landing under the hearth's chimney breast. */
function stairwell(p: PrefabBuilder, f: number) {
  const stair = B.OakStairs + (p.rotation + 1) % 4
  for (let step = 1; step <= f; step++) {
    if (step > 1) p.box(-step, 1, -3, -step, step - 1, -2, B.OakParquet)
    p.box(-step, step, -3, -step, step, -2, stair)
  }
  p.box(-f + 1, f, -3, -1, f, -2, B.Air)
  p.box(-f + 1, f + 1, -1, 0, f + 1, -1, B.OakFence)
  p.box(0, f + 1, -3, 0, f + 1, -2, B.OakFence)
}

/** Tables by the windows, a panelled counter with the cask store behind it, and the open hearth. */
function taproom(p: PrefabBuilder) {
  p.box(2, 1, -1, 5, 1, -1, B.WoodPaneling)
  p.cell(3, 2, -1, B.CeramicJug)
  p.cell(5, 2, -1, B.PotionBottles)
  p.box(7, 1, -3, 7, 2, -3, B.FreightCrate)
  p.cell(6, 1, -3, B.FreightCrate)
  p.box(7, 1, -2, 7, 2, -2, B.Bookcase)
  p.workspot('stock', 4, -2, [4, -3], 1)
  for (const [x, z] of [[-3, 2], [3, 2]]) {
    p.cell(x, 1, z, B.DiningTable)
    p.cell(x - 1, 1, z, B.WoodenSeat)
    p.cell(x + 1, 1, z, B.WoodenSeat)
    p.cell(x, 2, z, B.CeramicJug)
  }
  p.box(0, 1, 1, 0, 1, 3, B.RedCarpet)
  p.cell(0, 4, 0, B.HangingLantern)
  p.cell(-3, 4, 2, B.HangingLantern)
  // Hearth in the west gable wall.
  p.cell(-7, 0, 1, B.GraniteAshlar)
  p.cell(-7, 1, 1, B.Campfire)
  for (const z of [0, 2]) p.box(-7, 1, z, -7, 3, z, B.CutStone)
  p.cell(-7, 3, 1, B.CarvedKeystone)
  p.cell(-6, 1, 0, B.SplitFirewood + p.rotation % 2)
}

/** A common room at the stair head and a two-bed chamber behind a panelled partition. */
function guestRooms(p: PrefabBuilder, f: number) {
  const y = f + 1
  p.box(1, y, -4, 1, y + 2, 4, B.WoodPaneling)
  p.box(1, y, 0, 1, y + 1, 0, B.Air)
  p.bed(5, y, -4, 1)
  p.bed(5, y, 4, 1)
  p.cell(7, y, -3, B.CeramicJug)
  p.treasure(7, y, -4, [{ id: Item.CopperIngot, count: 3 }, { id: Item.Duskberries, count: 4 }])
  p.cell(5, y + 2, 0, B.HangingLantern)
  p.box(-2, y, 0, -2, y, 3, B.BlueCarpet)
  p.cell(-4, y, 2, B.DiningTable)
  p.cell(-5, y, 2, B.WoodenSeat)
  p.box(-1, y, 4, -1, y + 1, 4, B.Bookcase)
  p.cell(-2, y + 2, 1, B.HangingLantern)
}

/** A square stone flue from the hearth through the roof, capped with a slab. */
function chimney(p: PrefabBuilder, x: number, z: number, top: number) {
  p.box(x, 4, z, x, top, z, B.CutStone)
  p.cell(x, top + 1, z, B.StoneHalf)
}
