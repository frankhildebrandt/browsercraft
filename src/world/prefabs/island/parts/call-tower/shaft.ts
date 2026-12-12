import { Block as B } from '../../../../block-ids'
import { cedar, woodVariant } from '../../../../wood-species'
import type { PrefabBuilder } from '../../prefab-builder'
import { SPIRE, TIERS } from './roofs'

/** Floors of the caller's loft, the tally loft and the drum room, and the offset of the four main posts. */
export const TOWER = { calling: 6, tallies: 12, drum: 18, post: 2 } as const

const casement = woodVariant(B.OakWindow, cedar)
const rail = woodVariant(B.OakFence, cedar)
const tread = woodVariant(B.OakStairs, cedar)

/** Run `draw` on the column at distance `r` and offset `a` of each of the four sides. `axis` is 1 on the X sides. */
export function onSides(r: number, a: number, draw: (x: number, z: number, axis: 0 | 1) => void) {
  for (const s of [-1, 1]) {
    draw(a, s * r, 0)
    draw(s * r, a, 1)
  }
}

/** Plank walls that step inwards behind the roofs, with a glazed or slatted course where they show between two eaves. */
export function steppedShaft(p: PrefabBuilder) {
  for (const [index, { y, wall }] of TIERS.entries()) {
    const top = (TIERS[index + 1]?.y ?? SPIRE.y) - 1
    for (let a = -wall; a <= wall; a++) onSides(wall, a, (x, z, axis) => {
      p.box(x, y, z, x, top, z, Math.abs(a) === wall ? B.CedarLog : B.CedarBoards)
      if (Math.abs(a) === wall) return
      const window = index < 4 && Math.abs(a) % 2 === 0 && index !== 0
      p.cell(x, top, z, window ? casement + (p.rotation + axis) % 2 : B.BambooSlats)
    })
  }
  drumOpenings(p)
  floors(p)
}

/** The drum room is open above its sill on all sides, so the beat carries over the trees. */
function drumOpenings(p: PrefabBuilder) {
  const { wall } = TIERS[4]
  for (let a = -wall + 1; a < wall; a++) onSides(wall, a, (x, z) => {
    if (Math.abs(a) === 2) return
    p.cell(x, TOWER.drum + 2, z, rail)
    p.cell(x, TOWER.drum + 3, z, B.Air)
  })
}

/**
 * The three floors round the four main posts. Between the posts every floor is open, so the light of the fire
 * reaches the drum; a plank screen at the back of the opening carries the ladder to the drum room.
 */
function floors(p: PrefabBuilder) {
  const { calling, tallies, drum, post } = TOWER
  for (const [floor, reach] of [[calling, 5], [tallies, 4], [drum, 3]] as const) {
    p.box(-reach, floor, -reach, reach, floor, reach, B.CedarParquet)
    p.box(-1, floor, -1, 1, floor, 1, B.Air)
  }
  for (const x of [-post, post]) for (const z of [-post, post]) p.box(x, 1, z, x, drum, z, B.CedarLog)
  for (const floor of [calling, tallies]) for (let a = -1; a <= 1; a++) onSides(post, a, (x, z) => p.cell(x, floor + 1, z, rail))
  p.box(-1, tallies, -1, 1, drum, -1, B.CedarBoards)
  p.box(-1, tallies + 1, -post, 1, drum - 1, -post, B.Air)
  p.box(0, tallies + 1, -post, 0, drum, -post, B.OakLadder + p.rotation % 4)
}

/** The flights in local columns, for walking them in a test. */
export const FLIGHTS = {
  hall: { foot: [4, -3], head: [-3, -3] }, loft: { foot: [3, 4], head: [3, -3] },
} as const

/** Two blocks wide along the back of the hall, then a single lane between the right-hand posts and the wall. */
export function stairs(p: PrefabBuilder) {
  const { calling, tallies } = TOWER
  for (let step = 1; step <= 6; step++) {
    const x = FLIGHTS.hall.foot[0] - step
    for (const z of [-4, -3]) flightStep(p, x, step, z, 1)
    const z = FLIGHTS.loft.foot[1] - step
    flightStep(p, FLIGHTS.loft.foot[0], calling + step, z, 2)
  }
  for (const z of [-4, -3]) p.cell(2, calling + 1, z, rail)
  p.cell(3, tallies + 1, 2, rail)
}

/** A tread on a stringer block with three clear blocks above it. */
function flightStep(p: PrefabBuilder, x: number, y: number, z: number, climb: number) {
  p.box(x, y + 1, z, x, y + 3, z, B.Air)
  p.cell(x, y, z, tread + (p.rotation + climb) % 4)
  if (y !== 1 && y !== TOWER.calling + 1) p.cell(x, y - 1, z, B.CedarBoards)
}
