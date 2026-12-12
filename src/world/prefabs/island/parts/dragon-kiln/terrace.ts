import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { stoneApproach } from '../entrance-steps'
import { GREEN_BOWL } from './chambers'
import { AISLE, PAVING, saddleAlongZ, type Covering } from './shelter'
import { clearAbove, TERRACE } from './plan'

/** Upper state of a half block, so that ware stands flush on the board. */
const BOARD = B.LarchHalf + 1

/** The level work terrace at the upper end: throwing room, drying rack, clay store and the public approach. */
export function potteryTerrace(p: PrefabBuilder, { covering }: { covering: Covering }) {
  const { west, east, back, front } = TERRACE
  for (let x = west; x <= east; x++) for (let z = back; z <= front; z++) {
    const rim = x === west || x === east || z === front || (z === back && Math.abs(x) > AISLE.post)
    clearAbove(p, x, z, 0)
    p.post(x, 0, z, p.palette.stone)
    p.cell(x, 0, z, rim ? B.CutStone : PAVING.paving)
    const beyond = x === west ? p.ground(x - 1, z) : x === east ? p.ground(x + 1, z) : z === back ? p.ground(x, z - 1) : 0
    if (rim && beyond < -2) p.cell(x, 1, z, B.LarchFence)
  }
  p.place(throwingRoom, [-8, 0, 14], { covering })
  p.place(dryingRack, [7, 0, 15], { covering })
  clayStore(p)
  for (const x of [-2, 2]) {
    p.cell(x, 1, front, B.LarchLog)
    p.cell(x, 2, front, B.CopperLantern)
  }
  stoneApproach(p, front + 1)
}

/** Seven by six blocks, entered from the terrace on +x: the wheel in the light, boards of ware and a bed. */
function throwingRoom(p: PrefabBuilder, { covering }: { covering: Covering }) {
  const w = 3, l = 5
  p.box(-w, 1, 0, w, 1, l, p.palette.stone)
  p.box(-w, 2, 0, w, 4, l, p.palette.wood)
  for (const x of [-w, w]) for (const z of [0, l]) p.box(x, 1, z, x, 4, z, B.LarchLog)
  p.box(-w + 1, 1, 1, w - 1, 4, l - 1, B.Air)
  p.box(-w + 1, 0, 1, w - 1, 0, l - 1, p.palette.wood)
  for (const x of [-1, 1]) p.box(x, 2, l, x, 3, l, B.WhiteCasement + p.rotation % 2)
  p.box(-w, 2, 2, -w, 3, 2, B.WhiteCasement + (p.rotation + 1) % 2)
  saddleAlongZ(p, { half: w + 1, z0: -1, z1: l + 1, y: 5, covering })
  for (const z of [0, l]) for (let x = -w + 1; x < w; x++) p.box(x, 5, z, x, 4 + w - Math.abs(x), z, x === 0 ? B.LarchLog : p.palette.wood)
  p.box(w, 1, 3, w, 2, 3, B.Air)

  for (const y of [1, 3]) p.box(-w + 1, y, 1, w - 1, y, 1, BOARD)
  for (let x = -w + 1; x < w; x++) {
    p.cell(x, 2, 1, x % 2 ? B.CeramicJug : GREEN_BOWL)
    p.cell(x, 4, 1, x % 2 ? B.ClayPlanter : B.CeramicJug)
  }
  p.cell(0, 1, 3, B.Millstone)
  p.cell(-1, 1, 3, B.WoodenSeat)
  p.bed(-w + 1, 1, l - 2, 0)
  p.cell(w - 1, 1, l - 1, B.Bench)
  p.box(-w + 1, 5, 2, w - 1, 5, 2, B.LarchLog)
  p.cell(0, 4, 2, B.HangingLantern)
  p.workspot('hammer', 1, 3, [0, 3], 1)
}

/** Raw bowls dry on boards along both open sides of a little roof. */
function dryingRack(p: PrefabBuilder, { covering }: { covering: Covering }) {
  for (const x of [-2, 2]) {
    for (const z of [0, 4]) p.box(x, 1, z, x, 4, z, B.LarchLog)
    for (const y of [1, 3]) p.box(x, y, 1, x, y, 3, BOARD)
    for (let z = 1; z <= 3; z++) {
      p.cell(x, 2, z, z === 2 ? B.ClayPlanter : B.CeramicJug)
      p.cell(x, 4, z, z === 2 ? B.CeramicJug : B.ClayPlanter)
    }
  }
  saddleAlongZ(p, { half: 3, z0: -1, z1: 5, y: 5, covering })
  for (const z of [0, 4]) {
    p.box(-1, 5, z, 1, 5, z, B.LarchLog)
    p.cell(0, 6, z, B.LarchLog)
  }
  p.cell(0, 4, 0, B.HangingLantern)
  p.workspot('stock', 1, 2, [2, 2], 1)
}

/** A boarded slip tub and a heap of the amber clay it is mixed from. */
function clayStore(p: PrefabBuilder) {
  const z = TERRACE.back + 1
  p.box(7, 1, z - 1, 10, 1, z + 1, p.palette.wood)
  p.box(8, 1, z, 9, 1, z, B.Water)
  p.box(6, 1, z - 1, 6, 1, z + 1, B.AmberClay)
  p.cell(6, 2, z, B.AmberClay)
  p.workspot('water', 8, z + 2, [8, z], 1)
}
