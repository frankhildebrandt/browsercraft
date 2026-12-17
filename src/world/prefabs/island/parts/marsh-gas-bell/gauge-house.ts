import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { cultivatedBed } from '../cultivated-bed'
import { stoneApproach } from '../entrance-steps'
import { houseRoof } from '../toolkit'
import { HOUSE, WORKS, alongX, inDisc } from './plan'

/** Local row of the stair foot inside the back door. */
const STEP = HOUSE.back + 1

/**
 * The little brick house where the gas is measured and the lanterns are lent. Its back door opens onto the walk
 * round the basin, and the pipe to the bell leaves through the gable above it.
 */
export function gaugeHouse(p: PrefabBuilder) {
  const { half: w, back, front } = HOUSE
  for (let x = -w; x <= w; x++) for (let z = back; z <= front; z++) p.post(x, 0, z, B.Serpentine)
  p.box(-w, 1, back, w, 4, front, B.Brick)
  for (const x of [-w, w]) for (const z of [back, front]) p.box(x, 1, z, x, 4, z, B.MossCobble)
  p.box(-w + 1, 1, back + 1, w - 1, 4, front - 1, B.Air)
  p.box(-w + 1, 0, back + 1, w - 1, 0, front - 1, p.palette.wood)
  p.place(houseRoof, [0, 5, (back + front) / 2], { halfWidth: w, halfLength: (front - back) / 2, covering: 'patina', form: 'gable' })
  for (const x of [-2, 2]) p.box(x, 2, front, x, 3, front, alongX(p, B.IronWindow))
  for (const z of [13, 14]) p.cell(-w, 2, z, B.IronWindow + (p.rotation + 1) % 2)
  p.box(0, 1, front, 0, 2, front, B.Air)
  const stair = B.StoneStairs + (p.rotation + 2) % 4
  p.cell(0, 1, STEP, stair)
  p.cell(0, 2, back, stair)
  p.box(0, 3, back, 0, 4, back, B.Air)
  p.cell(0, WORKS.walk + 1, WORKS.rim, B.Air)
  regulator(p)
  lendingRoom(p)
}

/** Grille, gauge plate and the copper pipe that crosses above the walk to the bell. */
function regulator(p: PrefabBuilder) {
  p.cell(1, 1, STEP, B.CopperGrille)
  p.cell(1, 2, STEP, B.BrassPanel)
  p.box(1, 3, STEP, 1, 6, STEP, B.CopperFence)
  p.box(1, 6, WORKS.pool, 1, 6, HOUSE.back, B.CopperFence)
}

/** Bottles on the west side and the rack of lanterns opposite. The middle hook has been empty for years. */
function lendingRoom(p: PrefabBuilder) {
  for (const z of [13, 14, 15]) p.cell(-2, 1, z, z === 14 ? B.Bookcase : B.DiningTable)
  for (const z of [13, 15]) p.cell(-2, 2, z, B.PotionBottles)
  p.box(2, 4, 13, 2, 4, 15, B.TarredTimber)
  for (const z of [13, 15]) p.cell(2, 3, z, B.HangingLantern)
  p.cell(2, 3, 14, B.IronBridgeHanger)
  p.workspot('sweep', 1, 14, [2, 14], 1)
}

/** A paved yard with two lamp posts at the approach, crates of bottles and the bed of bog berries beside the house. */
export function yard(p: PrefabBuilder) {
  const { half, back, front, yard: edge } = HOUSE
  const reach = WORKS.rim - 1
  for (let x = -reach; x <= reach; x++) for (let z = back - 1; z <= edge; z++) {
    if (inDisc(WORKS.rim, x, z) || (Math.abs(x) <= half && z <= front)) continue
    p.post(x, 0, z, z === edge || Math.abs(x) === reach ? p.palette.stone : B.GardenPaving)
  }
  for (const x of [-3, 3]) {
    p.box(x, 1, edge, x, 2, edge, p.palette.beam)
    p.cell(x, 3, edge, B.CopperLantern)
  }
  for (const [x, z] of [[8, 15], [7, 15], [8, 16]]) p.cell(x, 1, z, B.FreightCrate)
  p.cell(8, 2, 15, B.CeramicJug)
  p.workspot('harvest', -7, back + 1, [-7, back + 2], 1)
  p.place(cultivatedBed, [-8, 0, back + 2], { width: 3, depth: 3, worn: false })
  stoneApproach(p, edge + 1, { tread: B.StoneStairs, footing: p.palette.stone })
}
