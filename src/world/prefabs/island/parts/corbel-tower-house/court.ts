import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { stoneApproach } from '../entrance-steps'
import { BAKERY, COURT, HOUSE, KEEP, masonry, type Finish } from './plan'

/** Found the whole house on a basalt plinth that evens out the lava terraces, and pave the court. */
export function plinth(p: PrefabBuilder) {
  const { x0, x1, z1 } = COURT
  for (let x = x0; x <= x1; x++) for (let z = KEEP.z - KEEP.half; z <= z1; z++) {
    if (z < HOUSE.z0 && x < KEEP.x - KEEP.half) continue
    p.post(x, 0, z, B.BasaltBricks)
    if (z > HOUSE.z1) p.cell(x, 0, z, B.GardenPaving)
  }
}

/** The walled court: gate with the cracked stone door, trough for the goats and a sail over the resting place. */
export function goatCourt(p: PrefabBuilder, finish: Finish) {
  const { x0, x1, z1, wall } = COURT
  for (let x = x0; x <= x1; x++) wallColumn(p, finish, x, z1, Math.min(x - x0, x1 - x))
  for (let z = KEEP.z + KEEP.half + 1; z < z1; z++) wallColumn(p, finish, x1, z, z1 - z)
  for (let z = BAKERY.z1 + 1; z < z1; z++) wallColumn(p, finish, x0, z, z1 - z)
  gate(p, finish, wall)
  trough(p, 4, 1)
  restingPlace(p, finish)
  for (let x = 4; x <= 9; x++) p.cell(x, p.ground(x, z1 + 1) + 1, z1 + 1, p.palette.food.block)
  p.cell(-3, p.ground(-3, z1 + 1) + 1, z1 + 1, B.TrailSign)
  p.workspot('sweep', 1, 3, [2, 3], 1)
  stoneApproach(p, z1 + 1, { tread: B.BasaltStairs, footing: B.BasaltBricks })
}

function wallColumn(p: PrefabBuilder, finish: Finish, x: number, z: number, fromCorner: number) {
  for (let y = 0; y <= COURT.wall; y++) masonry(p, finish, x, y, z, fromCorner)
  p.cell(x, COURT.wall + 1, z, finish.wash)
}

/** One polished lintel spans the gate. The open door leaf is a slab of the same stone, cracked across from corner to corner. */
function gate(p: PrefabBuilder, { wash }: Finish, height: number) {
  const z = COURT.z1
  for (const x of [-2, 2]) p.box(x, 1, z, x, height + 1, z, wash)
  p.box(-1, 1, z, 1, height, z, B.Air)
  p.box(-2, height + 1, z, 2, height + 1, z, B.PolishedObsidian)
  p.box(-1, height + 2, z, 1, height + 2, z, B.BasaltHalf)
  for (let k = 0; k < 3; k++) for (let y = 1; y <= height; y++) {
    p.cell(-2, y, z - 1 - k, y === k + 1 ? B.TuffBricks : B.PolishedObsidian)
  }
  p.box(-1, 0, z, 1, 0, z, B.PolishedObsidian)
}

/** Sunk water, so the court floor holds it, behind a low kerb the goats can drink over. */
function trough(p: PrefabBuilder, x: number, z: number) {
  p.box(x - 1, -1, z - 1, x + 4, 0, z + 2, B.BasaltBricks)
  p.box(x - 1, 1, z - 1, x + 4, 1, z + 2, B.BasaltHalf)
  p.box(x, 0, z, x + 3, 0, z + 1, B.Water)
  p.box(x, 1, z, x + 3, 1, z + 1, B.Air)
}

function restingPlace(p: PrefabBuilder, { sail }: Finish) {
  const back = BAKERY.z1 + 1, front = COURT.z1 - 1
  for (const x of [-8, -3]) p.box(x, 1, front, x, 4, front, B.CedarLog)
  p.cell(-3, 4, back, B.CedarLog)
  p.box(-3, 1, back, -3, 3, back, B.CedarLog)
  p.box(-8, 5, back, -2, 5, front, sail)
  p.box(-8, 1, back, -5, 1, back, B.UpholsteredBench)
  p.cell(-6, 1, 7, B.DiningTable)
  p.cell(-6, 2, 7, B.CeramicJug)
  for (const x of [-7, -5]) p.cell(x, 1, 7, B.WoodenSeat)
  p.cell(-6, 4, 6, B.HangingLantern)
  p.cell(9, 1, 8, B.HayBale)
  p.cell(9, 1, 7, B.HayBale)
  p.cell(9, 2, 8, B.HayBale)
  for (const [x, z] of [[3, 8], [9, -4]]) p.cell(x, 1, z, B.CopperLantern)
}
