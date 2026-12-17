import { Block as B } from '../../../../block-ids'
import { gothicSpire } from '../toolkit'
import type { LaneFrame } from './frame'
import { LANES } from './plan'

/** What stands over the watch room: a belfry with the watchman's bell, or nothing beside a tall bakery chimney. */
export type Landmark = 'Glockentürmchen' | 'Hoher Backschlot'

/** Foot of the bell rope in the watch room, in the middle of the belfry. */
const BELFRY = { x: -7, z: 5, opening: 3, eaves: 5 } as const

/** Everything that gives the rooms away from above: chimneys, the belfry and a bed of cliff fennel. */
export function meadowMarks(f: LaneFrame, landmark: Landmark) {
  const tall = landmark === 'Hoher Backschlot'
  // Flues rise through the rock between the upper chambers, the bakery's behind a painted door.
  chimney(f, -10, 7, LANES.upper + 1, 3)
  chimney(f, 5, 6, LANES.upper + 1, 3)
  chimney(f, 11, 3, LANES.lower + 4, 4)
  chimney(f, -3, 3, LANES.lower + 4, 4)
  if (tall) bakeryStack(f)
  else belfry(f)
  for (let x = 2; x <= 5; x++) for (const z of [8, 9]) {
    f.cell(x, 0, z, B.TilledEarth)
    f.cell(x, 1, z, f.p.palette.food.block)
  }
}

function chimney(f: LaneFrame, x: number, z: number, from: number, top: number) {
  f.box(x, from, z, x, top, z, B.Brick)
}

/** Thicken the bakery flue into a stack that outlines the lane from far away. */
function bakeryStack(f: LaneFrame) {
  f.box(-4, 1, 3, -2, 2, 5, B.Brick)
  f.box(-4, 3, 3, -3, 8, 4, B.Brick)
  f.box(-4, 7, 3, -3, 7, 4, B.Limewash)
}

function belfry(f: LaneFrame) {
  const { x, z, opening, eaves } = BELFRY
  f.box(x - 1, 0, z - 1, x + 1, eaves, z + 1, B.Chalk)
  f.box(x - 1, 1, z - 1, x + 1, 1, z + 1, B.Flint)
  f.box(x - 1, opening, z, x + 1, opening + 1, z, B.Air)
  f.box(x, opening, z - 1, x, opening + 1, z + 1, B.Air)
  f.cell(x, eaves - 1, z, B.ShipBell)
  f.box(x, LANES.upper + 3, z, x, eaves - 2, z, B.HempBridgeHanger)
  f.box(x - 2, eaves, z - 2, x + 2, eaves, z + 2, B.SlateAshlar)
  f.place(gothicSpire, [x, eaves + 1, z], { radius: 2 })
}
