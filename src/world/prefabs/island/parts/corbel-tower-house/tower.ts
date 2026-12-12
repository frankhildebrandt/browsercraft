import { Block as B, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { HOUSE, KEEP, STOREY, beamFloor, doorway, shell, slit, type Finish } from './plan'

const { x: cx, z: cz, half } = KEEP
const inner = half - 1
/** Row of the stair along the rear wall; rooms lie in front of it. */
const lane = cz - inner

/** The slender corner tower: one room per storey, each reached by free steps out of the rear wall. */
export function cornerTower(p: PrefabBuilder, finish: Finish) {
  const { storeys } = finish
  const top = storeys * STOREY
  shell(p, finish, [cx - half, cz - half, cx + half, cz + half], 0, top)
  p.box(cx - inner, 1, cz - inner, cx + inner, top - 1, cz + inner, B.Air)
  p.box(cx - inner, 0, cz - inner, cx + inner, 0, cz + inner, B.TuffBricks)
  for (let k = 0; k < storeys; k++) {
    const y = k * STOREY
    beamFloor(p, cx - inner, cz - inner, cx + inner, cz + inner, y + STOREY)
    flight(p, y)
    slit(p, finish, cx + half, y + 2, cz, 'z')
    slit(p, finish, cx, y + 2, cz + half, 'x')
    // The house covers the lower storeys on the west side.
    if (k > 2) slit(p, finish, cx - half, y + 2, cz, 'z')
    p.cell(cx, y + STOREY - 1, cz + 1, B.HangingLantern)
  }
  for (let k = 0; k <= 2; k++) doorway(p, HOUSE.x1, k * STOREY + 1, cz + 1)
  rooms(p, storeys)
  lookout(p, finish, top)
}

/** Five steps stick out of the rear wall, the lowest turned towards the room; the floor stays open over the upper four. */
function flight(p: PrefabBuilder, y: number) {
  const foot = cx - inner
  p.box(foot + 1, y + STOREY, lane, cx + inner, y + STOREY, lane, B.Air)
  for (let step = 0; step < STOREY; step++) {
    p.cell(foot + step, y + 1 + step, lane, B.BasaltStairs + (p.rotation + (step ? 3 : 2)) % 4)
  }
}

/** The toll of the glassmakers lies in the highest room, where no goat gets. */
function rooms(p: PrefabBuilder, storeys: number) {
  const right = cx + inner, front = cz + inner
  p.cell(right, 1, front, B.FreightCrate)
  p.cell(right, 2, front, B.CeramicJug)
  p.cell(right, 1, cz, B.Millstone)
  p.cell(right, STOREY + 1, front, B.Bookcase)
  p.cell(right, STOREY + 2, front, B.Bookcase)
  p.cell(right, STOREY + 1, cz, B.WoodenSeat)
  p.box(right - 1, 2 * STOREY + 1, front, right, 2 * STOREY + 1, front, B.HayBale)
  const y = (storeys - 1) * STOREY + 1
  p.treasure(right, y, front, [{ id: Item.Glass, count: 3 }, { id: Item.TitaniumIngot, count: 1 },
    { id: Item.CopperIngot, count: 2 }, { id: p.palette.food.item, count: 4 }])
  p.cell(right, y, front - 1, B.MarketScale)
  p.box(cx - 1, y, cz, cx, y, cz + 1, B.BlueCarpet)
  p.cell(cx - inner, y, front, B.WoodenSeat)
}

/** The platform has a washed parapet and, on each side, a stone box on two corbels with a lookout slot at eye height. */
function lookout(p: PrefabBuilder, { wash }: Finish, top: number) {
  shellRing(half, (u, v) => p.cell(cx + u, top + 1, cz + v, wash))
  for (const [dx, dz] of [[0, 1], [-1, 0], [0, -1], [1, 0]]) for (let a = -1; a <= 1; a++) {
    const x = cx + dx * half + dz * a, z = cz + dz * half + dx * a
    const ox = x + dx, oz = z + dz
    p.cell(x, top + 1, z, B.Air)
    p.box(ox, top - 1, oz, ox, top + 2, oz, B.BasaltBricks)
    p.cell(ox, top + 3, oz, wash)
    if (a) p.cell(ox, top - 2, oz, B.BasaltHalf + 1)
    else p.cell(ox, top + 2, oz, B.Air)
  }
  for (const [u, v] of [[half, half], [-half, half], [half, -half], [-half, -half]]) {
    p.cell(cx + u, top + 2, cz + v, B.CopperLantern)
  }
  // A rail guards the open stair end; the last step comes up beside it.
  for (let x = cx - inner + 1; x < cx + inner; x++) p.cell(x, top + 1, lane + 1, B.StoneFence)
  p.workspot('watch', cx, cz + inner, [cx, cz + 9], top + 1)
}

function shellRing(r: number, visit: (u: number, v: number) => void) {
  for (let u = -r; u <= r; u++) for (let v = -r; v <= r; v++) if (Math.max(Math.abs(u), Math.abs(v)) === r) visit(u, v)
}
