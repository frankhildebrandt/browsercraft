import { Block as B, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/**
 * The shaft in plan: `ladder` is the row of the two ladder flights, `front` the last row of the hoisting compartment, with
 * the fenced partition between them. `rest` and `floor` are the heights of the resting stage and of the mine.
 */
export const SHAFT = { half: 1, ladder: -16, front: -13, rest: -6, floor: -12 } as const

/** Excavate the shaft, the station below it and the gallery back under the whim, all lined with stone. */
export function buttonMine(p: PrefabBuilder) {
  const { half, ladder, front, floor } = SHAFT
  const roof = floor + 4
  linedRoom(p, [-half, roof, ladder, half, 0, front])
  linedRoom(p, [-1, floor + 1, front + 2, 0, roof - 1, -2])
  linedRoom(p, [-2, floor + 1, -1, 2, roof - 1, 1])
  linedRoom(p, [-2, floor + 1, ladder, 2, roof - 1, front + 1])
  // Each lining closed the rooms dug before it; open the passages between them again.
  p.box(-half, roof, ladder, half, roof, front, B.Air)
  for (const z of [front + 2, -2]) p.box(-1, floor + 1, z, 0, roof - 1, z, B.Air)
  ladderWay(p)
  timbering(p)
  station(p)
  buttonFace(p)
}

type Room = readonly [x0: number, y0: number, z0: number, x1: number, y1: number, z1: number]

/** Carve a room and leave one block of stone around it, so slopes and caves cannot break in. */
function linedRoom(p: PrefabBuilder, [x0, y0, z0, x1, y1, z1]: Room) {
  p.box(x0 - 1, y0 - 1, z0 - 1, x1 + 1, Math.min(-1, y1 + 1), z1 + 1, B.Shale)
  p.box(x0, y0, z0, x1, y1, z1, B.Air)
}

/** Two ladder flights of six blocks with a resting stage between them, screened from the tubs by a timber partition. */
function ladderWay(p: PrefabBuilder) {
  const { half, ladder, front, rest, floor } = SHAFT
  const rungs = B.OakLadder + (p.rotation + 2) % 4
  const screen = ladder + 1
  p.box(-half, floor + 4, screen, half, -1, screen, B.OakFence)
  for (let y = floor + 4; y < 0; y += 3) p.box(-half, y, screen, half, y, screen, B.CedarLog)
  // The bank floor covers the ladder compartment except for the hatch over the upper flight.
  p.box(-half, 0, ladder, half, 0, screen, B.TarredTimber)
  p.cell(-half, 0, ladder, B.Air)
  p.box(-half, rest, ladder, half - 1, rest, ladder, B.CedarBoards)
  p.box(-half, rest + 1, ladder, -half, 0, ladder, rungs)
  p.box(half, floor + 1, ladder, half, rest + 2, ladder, rungs)
  // A rail runs around the open hoisting compartment.
  for (const x of [-half - 1, half + 1]) p.box(x, 1, screen, x, 1, front + 1, B.OakFence)
  for (const z of [screen, front + 1]) p.box(-half, 1, z, half, 1, z, B.OakFence)
}

/** Log frames every third block carry the shaft, the station and the gallery. */
function timbering(p: PrefabBuilder) {
  const { half, ladder, front, floor } = SHAFT
  for (let y = -3; y > floor + 4; y -= 3) {
    for (const x of [-half - 1, half + 1]) p.box(x, y, ladder, x, y, front, B.CedarLog)
    p.box(-half, y, front + 1, half, y, front + 1, B.CedarLog)
  }
  for (let z = front + 3; z <= -2; z += 3) {
    for (const x of [-2, 1]) p.box(x, floor + 1, z, x, floor + 3, z, B.CedarLog)
    p.box(-1, floor + 3, z, 0, floor + 3, z, B.CedarLog)
  }
}

/** Below the shaft stands the second tub beside the rails, with lamps and the coal the burner delivered. */
function station(p: PrefabBuilder) {
  const { front, floor, ladder } = SHAFT
  const y = floor + 1
  p.cell(1, y, front - 1, B.FreightCrate)
  p.box(0, y, front, 0, y, -1, B.MineTrack + p.rotation % 2)
  p.box(-2, y, front - 1, -2, y, front, B.FreightCrate)
  p.cell(-2, y + 1, front, B.Coal)
  p.cell(-2, y, front + 1, B.Coal)
  p.cell(2, y + 2, front + 1, B.HangingLantern)
  p.cell(-2, y + 2, ladder, B.HangingLantern)
  for (const z of [-9, -5]) p.cell(-1, y + 2, z, B.HangingLantern)
}

/** The gallery ends exactly under the whim: four ores in a row, the fifth beside them, and the miners' chest. */
function buttonFace(p: PrefabBuilder) {
  const y = SHAFT.floor + 1
  p.box(-2, y + 1, 2, 1, y + 1, 2, B.TinOre)
  p.cell(2, y, 2, B.TinOre)
  p.cell(0, y + 2, 0, B.HangingLantern)
  p.cell(-2, y, 1, B.FreightCrate)
  p.cell(-2, y, -1, B.Coal)
  p.treasure(1, y, 1, [{ id: Item.TinIngot, count: 5 }, { id: B.Torch, count: 6 }, { id: B.Coal, count: 4 }, { id: Item.CopperPick, count: 1 }])
}
