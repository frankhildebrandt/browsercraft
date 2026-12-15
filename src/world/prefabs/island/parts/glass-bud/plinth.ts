import { Block as B, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { stoneApproach } from '../entrance-steps'
import { FRONT, HOUSE, WELL, inDisc, onOutline, side } from './plan'

/** Middle column of the two-wide outside flights left and right of the door. */
const flights = [-1, 1] as const

/**
 * The round plinth of granite. It carries the terrace and the hall, holds the cascade room, and grows down to the
 * ground on the valley side.
 */
export function plinth(p: PrefabBuilder) {
  const { plinth: radius, room, hall } = HOUSE
  for (let x = -radius; x <= radius; x++) for (let z = -radius; z <= radius; z++) {
    if (!inDisc(radius, x, z)) continue
    const edge = onOutline(radius, x, z)
    p.post(x, 0, z, edge && pilaster(x, z) ? B.QuartzPillar : B.GraniteAshlar)
    if (inDisc(room, x, z)) {
      p.cell(x, 0, z, B.MarbleTiles)
      p.cell(x, hall, z, B.MarbleTiles)
      continue
    }
    p.box(x, 1, z, x, hall - 1, z, edge && pilaster(x, z) ? B.QuartzPillar : B.GraniteAshlar)
    p.cell(x, hall, z, edge ? (x + z) % 2 ? B.GraniteAshlar : B.Amethyst : B.GraniteAshlar)
    if (edge) p.cell(x, hall + 1, z, B.CopperFence)
  }
  // The way in on the level of the yard.
  p.box(-1, 1, room, 1, hall - 1, radius, B.Air)
  p.box(-1, 0, room, 1, 0, radius, B.MarbleTiles)
}

/** Pale strips on the wall, in line with the pillars of the drum and the ribs of the dome. */
const pilaster = (x: number, z: number) => Math.min(Math.abs(x), Math.abs(z)) === side(HOUSE.drum)

/** The paved yard and the two marble flights up to the terrace, one on either side of the door. */
export function forecourt(p: PrefabBuilder) {
  const { door, yard } = FRONT
  for (let x = -7; x <= 7; x++) for (let z = 5; z <= yard; z++) {
    if (!inDisc(HOUSE.plinth, x, z)) p.post(x, 0, z, z === yard || Math.abs(x) === 7 ? B.GraniteAshlar : B.BlueSlate)
  }
  const stair = B.MarbleStairs + (p.rotation + 2) % 4
  for (const s of flights) {
    const [near, far] = [s * 4, s * 5]
    for (let step = 1; step <= HOUSE.hall; step++) {
      const z = door + HOUSE.hall - step
      for (const x of [near, far]) {
        p.box(x, 0, z, x, step - 1, z, B.GraniteAshlar)
        p.cell(x, step, z, stair)
      }
      for (const x of [near - s, far + s]) p.box(x, 0, z, x, step, z, B.GraniteAshlar)
      p.cell(far + s, step + 1, z, B.CopperFence)
      p.cell(near - s, step + 1, z, B.CopperFence)
    }
    // The rail opens where the flight arrives, and beside it for the turn towards the door.
    p.box(near - s, HOUSE.hall + 1, door - 2, far, HOUSE.hall + 1, door - 1, B.Air)
    p.cell(s * 3, 1, yard, B.GraniteColumn)
    p.cell(s * 3, 2, yard, B.QuartzLantern)
  }
  stoneApproach(p, yard + 1, { tread: B.MarbleStairs, footing: B.GraniteAshlar })
}

/**
 * The room under the hall. Meltwater comes down four steps into a basin set in the floor, between two narrow stairs.
 * A workbench of raw stone, a scale, a bed and a desk stand around it.
 */
export function cascadeRoom(p: PrefabBuilder, { accent }: { accent: number }) {
  const { room, hall } = HOUSE
  for (let x = -room; x <= room; x++) for (let z = -room; z <= room; z++) {
    if (inDisc(room, x, z)) p.box(x, 1, z, x, hall - 1, z, B.Air)
  }
  cascade(p, accent)
  // Wool to pack the finds in, and the scale they are weighed on, in two recesses of the thick wall.
  for (const s of [-1, 1]) p.box(s * 7, 1, -1, s * 8, 2, 1, B.Air)
  p.box(8, 1, -1, 8, 1, 1, B.HayBale)
  p.box(8, 2, 0, 8, 2, 1, B.CanvasLinen)
  p.cell(7, 1, 1, B.CanvasLinen)
  p.box(-8, 1, -1, -8, 1, 1, B.DiningTable)
  p.cell(-8, 2, 0, B.MarketScale)
  p.workspot('stock', -6, 0, [-8, 0], 1)
  // Sleeping place and desk behind the stairs.
  p.bed(-5, 1, -3, 0)
  p.cell(-3, 1, -4, B.Bookcase)
  p.box(4, 1, -4, 5, 1, -4, B.DiningTable)
  p.cell(4, 2, -4, B.CeramicJug)
  p.cell(3, 1, -5, B.Bookcase)
  p.workspot('study', 4, -3, [4, -4], 1)
  // A lump of raw quartz waits for the hammer beside the basin.
  p.cell(4, 1, 3, B.CutStone)
  p.cell(4, 2, 3, B.Quartz)
  p.workspot('mine', 4, 1, [4, 3], 1)
  p.treasure(-4, 1, 3, [{ id: Item.Crystal, count: 3 }, { id: B.Quartz, count: 4 }, { id: B.Amethyst, count: 2 },
    { id: B.QuartzLantern, count: 1 }, { id: B.TinPlate, count: 1 }])
  for (const x of [-3, 3]) for (const z of [-1, 4]) p.cell(x, hall - 1, z, B.HangingLantern)
}

/**
 * A water stair between two marble ones. Every step is a tank of its own: cheeks at both sides, the lit step
 * underneath and a chain in front that holds the water back, so nothing runs out when a neighbour changes.
 */
function cascade(p: PrefabBuilder, accent: number) {
  const { hall } = HOUSE
  const { half, back, front } = WELL
  p.box(-half, 1, back - 2, half, hall - 1, back - 1, B.GraniteAshlar)
  p.box(-half, hall, back, half, hall, front, B.Air)
  const stair = B.MarbleStairs + (p.rotation + 2) % 4
  for (let step = 1; step <= hall; step++) {
    const z = front - step
    for (const x of [-half, half]) {
      if (step > 1) p.box(x, 1, z, x, step - 1, z, B.QuartzPillar)
      p.cell(x, step, z, stair)
    }
    for (const x of [-1, 1]) p.box(x, 1, z, x, Math.min(hall, step + 1), z, accent)
    if (step > 1) p.box(0, 1, z, 0, step - 1, z, B.Glow)
    p.cell(0, step, z, B.Water)
    if (step < hall) p.cell(0, step + 1, z, B.CopperBridgeHanger)
  }
  p.box(-2, -1, front, 2, -1, front + 3, B.GraniteAshlar)
  p.box(-2, 0, front, 2, 0, front + 3, accent)
  p.box(-1, 0, front, 1, 0, front + 2, B.Water)
  for (const x of [-1, 1]) p.cell(x, 1, front, accent)
  p.cell(0, 1, front, B.CopperBridgeHanger)
}
