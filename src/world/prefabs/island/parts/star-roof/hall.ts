import { Block as B, Item } from '../../../../block-ids'
import { larch, mangrove, woodVariant } from '../../../../wood-species'
import type { PrefabBuilder } from '../../prefab-builder'
import { BATTEN, LOFT, ROOF, STAR_ROWS, roofY, type RoofEnd } from './plan'
import { pole } from './roof'

const tread = woodVariant(B.OakStairs, mangrove)
const hull = woodVariant(B.OakStairs, larch)
/** The beams under the eaves stand one column inside them. */
const WALL = { x: ROOF.half - 1, z0: ROOF.back + 1, z1: ROOF.front - 1 } as const

export interface HallStyle { readonly end: RoofEnd; readonly mat: number }

/** An open-sided hall: coral slabs carry the foot beams, timber posts the roof, and nothing closes the sides. */
export function assemblyHall(p: PrefabBuilder, { end, mat }: HallStyle) {
  for (let x = -ROOF.half; x <= ROOF.half; x++) for (let z = ROOF.back; z <= ROOF.front; z++) {
    const rim = Math.abs(x) >= WALL.x || z <= WALL.z0 || z >= WALL.z1
    p.post(x, 0, z, rim ? B.Limestone : B.CoralSand)
  }
  p.box(-1, 0, LOFT.front, 1, 0, WALL.z1 - 1, mat)
  coralSlabs(p)
  frame(p, end)
  for (const s of [-1, 1]) seats(p, s, mat)
  loft(p)
  canoe(p)
}

function coralSlabs(p: PrefabBuilder) {
  for (const x of [-WALL.x, WALL.x]) {
    for (let z = WALL.z1; z >= WALL.z0; z -= 3) p.box(x, 1, z, x, 2, z, B.Limestone)
    p.box(x, 1, WALL.z0, x, 2, WALL.z0, B.Limestone)
    p.box(x, ROOF.eave, WALL.z0, x, ROOF.eave, WALL.z1, p.palette.beam)
  }
  for (const z of [WALL.z0, WALL.z1]) {
    for (const x of [-4, 4]) p.box(x, 1, z, x, 2, z, B.Limestone)
    p.box(-WALL.x, ROOF.eave, z, WALL.x, ROOF.eave, z, p.palette.beam)
  }
}

/** Two rows of posts under a ring of purlins, and king posts where the loft can carry them. */
function frame(p: PrefabBuilder, end: RoofEnd) {
  const { half, back } = LOFT, front = ROOF.front - ROOF.hip
  const purlin = ROOF.eave + ROOF.half - half - 1
  for (const x of [-half, half]) {
    for (const z of [back, LOFT.front, -2, front]) p.box(x, 1, z, x, purlin, z, p.palette.beam)
    p.box(x, purlin, back, x, purlin, front, p.palette.beam)
  }
  for (const z of [back, front]) p.box(-half, purlin, z, half, purlin, z, p.palette.beam)
  for (const z of [back, LOFT.front]) p.box(0, 1, z, 0, roofY(0, z, end) - 1, z, p.palette.beam)
}

/** Stools along one eave, each in front of its own mat, so a class can lie down and look up at the rafters. */
function seats(p: PrefabBuilder, s: number, mat: number) {
  for (let z = LOFT.front; z < WALL.z1 - 1; z++) {
    p.cell(s * 5, 0, z, mat)
    p.cell(s * 6, 0, z, mat)
    if (z % 2 === 0) p.cell(s * 6, 1, z, B.WickerStool)
    else if (z % 3 === 0) p.cell(s * 5, 1, z, B.BlueCarpet)
  }
}

/** The navigators' loft over the rear half, reached by a straight flight beside the aisle. */
function loft(p: PrefabBuilder) {
  const { half, back, front, floor } = LOFT
  p.box(-half, floor, back, half, floor, front, p.palette.wood)
  for (const z of [back, front]) p.box(-half, floor - 1, z, half, floor - 1, z, p.palette.beam)
  for (let y = 1; y <= floor; y++) {
    const z = front + floor + 1 - y
    if (y > 1) p.box(-3, y - 1, z, -2, y - 1, z, p.palette.wood)
    p.box(-3, y, z, -2, y, z, tread + (p.rotation + 2) % 4)
  }
  p.box(-1, floor + 1, front, half, floor + 1, front, pole)
  for (const x of [-half, half]) p.box(x, floor + 1, back, x, floor + 1, front, pole)
  p.box(-half, floor + 1, back, half, floor + 1, back, pole)
  p.box(-2, floor + 1, back + 2, 2, floor + 1, back + 3, B.BlueCarpet)
  p.cell(0, floor + 1, back + 1, B.ChartPlinth)
  p.cell(-1, floor + 1, back + 1, B.RopeCoil)
  p.cell(3, floor + 1, back + 1, B.CeramicJug)
  p.treasure(2, floor + 1, back + 1, [{ id: Item.BrinePearl, count: 4 }, { id: Item.Sunprism, count: 1 }, { id: Item.Brinefruit, count: 3 }])
  p.workspot('study', 0, back + 2, [0, back + 1], floor + 1)
}

/** A plank canoe, laid up in the shade below the loft. */
function canoe(p: PrefabBuilder) {
  const x = 2, z0 = LOFT.back - 2, z1 = LOFT.front - 1
  const plank = (dir: number) => hull + (p.rotation + dir) % 4
  p.box(x, 1, z0, x, 1, z1, B.LarchHalf)
  p.box(x - 1, 1, z0 + 1, x - 1, 1, z1 - 1, plank(1))
  p.box(x + 1, 1, z0 + 1, x + 1, 1, z1 - 1, plank(3))
  p.cell(x, 1, z0, plank(2))
  p.cell(x, 1, z1, plank(0))
  p.cell(x, 1, z0 + 2, B.RopeCoil)
  p.cell(-3, 1, LOFT.back + 1, B.FreightCrate)
  p.cell(-3, 1, LOFT.back + 2, B.CeramicJug)
}

/**
 * Shells lie on the battens where the stars stand that rise over them. The daughter's rough shell hangs in its own
 * sling from the third rafter, low enough to be found by hand in the dark.
 */
export function starShells(p: PrefabBuilder, { end, lying }: { end: RoofEnd; lying: (x: number, z: number) => boolean }) {
  const { crown, eave, eaveX } = BATTEN
  for (const z of STAR_ROWS) for (let x = -2; x <= 2; x++) {
    if (lying(x, z) && roofY(x, z, end) > crown + 2) p.cell(x, crown + 1, z, B.PearlShell)
  }
  for (const x of [-eaveX, eaveX]) for (const row of STAR_ROWS.slice(1)) for (const z of [row + 1, row + 2]) {
    if (lying(x, z)) p.cell(x, eave + 1, z, B.PearlShell)
  }
  const third = STAR_ROWS[2]
  for (const x of [0, 2]) p.box(x, 4, third, x, crown - 1, third, B.HempBridgeHanger)
  p.box(0, 3, third, 2, 3, third, pole)
  p.cell(1, 4, third, B.PearlShell)
  for (const [x, z] of [[-2, STAR_ROWS[0]], [2, STAR_ROWS[0]], [3, STAR_ROWS[2]], [3, STAR_ROWS[3]], [-3, STAR_ROWS[4]]]) {
    p.cell(x, crown - 1, z, B.HangingLantern)
  }
  for (const x of [-2, 2]) p.cell(x, LOFT.floor - 1, -10, B.HangingLantern)
}
