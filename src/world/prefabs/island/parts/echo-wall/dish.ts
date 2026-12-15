import { Block as B, Item } from '../../../../block-ids'
import { regionalBlockIds } from '../../../../regional-block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { DISC, DISH, along, dishAxis, facingHollow, type EchoPlan } from './layout'

/** Radii of the three rings by which the bowl recedes inside its rim. */
const RINGS = [4.2, 3.2, 1.5] as const

/** Depth of the bowl behind its rim, or nothing outside the disc. All rows share one upright rim, so it stays a circle. */
export function bowlDepth(dx: number, dy: number) {
  const distance = Math.hypot(dx, dy)
  return distance > DISC.radius + .5 ? undefined : RINGS.filter(radius => distance <= radius).length
}

/**
 * The listening dish: an upright marble bowl in a rim of green copper, carried clear of its block by two fins. An
 * ear rod in front of it runs down to the chamber underneath.
 */
export function listeningDish(p: PrefabBuilder, plan: EchoPlan) {
  const { half, top, front, back, floor } = DISH, { radius, foot, rim } = DISC
  const axis = along(plan, dishAxis(plan)), middle = foot + radius
  p.box(axis - half, floor, front, axis + half, top, back, B.Gypsum)
  for (const dx of [-2, 2]) for (let y = top + 1; y <= middle; y++) {
    p.box(axis + dx, y, rim + 1, axis + dx, y, back - Math.max(0, y - foot - 4), B.Limewash)
  }
  for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) {
    const depth = bowlDepth(dx, dy)
    if (depth === undefined) continue
    const x = axis + dx, y = middle + dy, z = rim + depth
    if (depth > 0) p.box(x, y, rim, x, y, z - 1, B.Air)
    // Two blocks thick, so that the shell stays closed from ring to ring.
    const [open, full] = depth === 0 ? [B.CopperRoof, B.OxidizedCopper] : [B.MarbleRoofPitch, B.Marble]
    // Rows that stand out over a deeper one must let the daylight through to it.
    const overhangs = dy > 0 && bowlDepth(dx, 0)! > depth
    p.box(x, y, z, x, y, z + 1, overhangs ? open + facingHollow(p) : full)
  }
  p.box(axis, top + 1, rim - 1, axis, middle, rim - 1, B.IronFence)
  p.box(axis, middle, rim, axis, middle, rim + 1, B.IronFence)
  p.cell(axis, top, rim - 1, B.CopperGrille)
  callChamber(p, plan, axis)
}

/** The chamber under the dish, half sunk into the dune. Steps lead down from the terrace behind it. */
function callChamber(p: PrefabBuilder, plan: EchoPlan, axis: number) {
  const { half, top, front, back, floor } = DISH
  for (let x = axis - half; x <= axis + half; x++) for (let z = front; z <= back; z++) p.post(x, floor, z, B.Gypsum)
  p.box(axis - half + 1, floor, front + 1, axis + half - 1, floor, back - 1, B.AcaciaParquet)
  p.box(axis - half + 1, floor + 1, front + 1, axis + half - 1, top - 1, back - 1, B.Air)
  const pane = B.StoneWindow + p.rotation % 2
  for (const x of [axis - 2, axis, axis + 2]) p.cell(x, top - 1, front, pane)
  // The steps start one column off the middle, clear of the approach between wall and dish.
  const x = axis + plan.side
  p.box(x, floor + 1, back, x, top - 1, back, B.Air)
  p.cell(x, floor, back, B.IvoryTile)
  for (let step = 1; step <= -floor; step++) {
    const z = back + step, y = floor + step
    p.post(x, y - 1, z, B.Gypsum)
    p.cell(x, y, z, B.LimestoneStairs + p.rotation % 4)
    p.box(x, y + 1, z, x, top + 1, z, B.Air)
    for (const edge of [-1, 1]) {
      p.post(x + edge, 0, z, B.Gypsum)
      p.cell(x + edge, 1, z, regionalBlockIds.gipsduenen)
    }
  }

  const y = floor + 1
  p.cell(axis, top - 1, front + 1, B.HangingLantern)
  p.cell(axis, y, front + 1, B.DiningTable)
  p.cell(axis + plan.side, y, front + 1, B.WoodenSeat)
  p.cell(axis - plan.side, y, front + 1, B.WoodenSeat)
  for (const z of [0, 1]) p.box(axis - plan.side * 3, y, z, axis - plan.side * 3, y + 1 - z, z, B.FreightCrate)
  p.cell(axis - plan.side * 3, y, 2, B.CeramicJug)
  p.cell(axis + plan.side * 3, y, 2, B.CeramicJug)
  p.cell(axis + plan.side * 3, y, back - 1, B.SaltLantern)
  p.box(axis + plan.side * 3, y, -1, axis + plan.side * 3, y + 1, -1, B.Bookcase)
  p.treasure(axis + plan.side * 3, y, 1, [{ id: p.palette.food.item, count: 4 }, { id: Item.TinIngot, count: 2 },
    { id: B.CanvasLinen, count: 2 }, { id: B.SaltLantern, count: 1 }])
  p.workspot('stock', axis - plan.side * 2, 1, [axis - plan.side * 3, 1], y)
}
