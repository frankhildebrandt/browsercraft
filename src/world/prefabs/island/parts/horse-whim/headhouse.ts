import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { cableState } from '../../../../../blocks/families/bridge-cable'
import { coneTop, coverings, HOUSE, RADIUS, ringOf, saddle, type Covering } from './roof'
import { SHAFT } from './mine'
import { ROPE } from './whim'

/**
 * The headhouse runs from the cone back over the shaft: two courses of stone, boards between log posts and a saddle roof
 * whose ridge dies into the tent, so the ropes reach the shaft under cover.
 */
export function headhouse(p: PrefabBuilder, { covering }: { covering: Covering }) {
  const { half, back, throat, eaves } = HOUSE
  for (let x = -half; x <= half; x++) for (let z = back; z < -3; z++) {
    if (ringOf(x, z) <= RADIUS) continue
    p.post(x, 0, z, B.Shale)
    if (Math.abs(x) < half && z > back) p.cell(x, 0, z, B.TarredTimber)
  }
  for (let z = back; z <= throat; z++) for (const x of [-half, half]) {
    const post = z === back || (z - back) % 5 === 0
    for (let y = 1; y < eaves; y++) if (y > coneTop(x, z)) p.cell(x, y, z, post ? B.CedarLog : y <= 2 ? B.Shale : B.CedarBoards)
  }
  for (let x = -half + 1; x < half; x++) {
    const top = eaves + half - Math.abs(x)
    p.box(x, 1, back, x, top - 1, back, B.CedarBoards)
    p.box(x, 1, back, x, 2, back, B.Shale)
    for (let z = back + 1; z <= throat; z++) if (ringOf(x, z) > RADIUS) p.box(x, 1, z, x, top - 1, z, B.Air)
  }
  p.box(-half + 1, eaves, back, half - 1, eaves, back, B.CedarLog)
  for (const x of [-2, 2]) p.box(x, 3, back, x, 4, back, B.OakWindow + p.rotation % 2)
  for (const x of [-half, half]) for (const z of [-12, -10]) p.box(x, 3, z, x, 4, z, B.OakWindow + (p.rotation + 1) % 2)
  saddle(p, { half: half + 1, eaves, from: back - 1, to: throat + 1, covering })
  belfry(p, covering)
  hoist(p)
  bankFurniture(p)
}

/** The shift bell hangs in an open rider on the ridge. */
function belfry(p: PrefabBuilder, covering: Covering) {
  const [skin, wedge] = coverings[covering]
  const y = HOUSE.eaves + HOUSE.half + 1, z = -14
  p.box(0, y, z - 1, 0, y, z + 1, B.CedarLog)
  for (const end of [z - 1, z + 1]) p.box(0, y + 1, end, 0, y + 2, end, B.OakFence)
  p.cell(0, y + 2, z, B.CedarLog)
  p.cell(0, y + 1, z, B.ShipBell)
  p.box(0, y + 3, z - 1, 0, y + 3, z + 1, skin)
  for (const x of [-1, 1]) p.box(x, y + 3, z - 1, x, y + 3, z + 1, wedge + (p.rotation + (x < 0 ? 3 : 1)) % 4)
}

/** Two ropes run from the drum over the sheaves: one tub hangs at the bank while the other stands in the mine. */
function hoist(p: PrefabBuilder) {
  const { y, x: side } = ROPE
  const beam = SHAFT.front - 1
  const line = B.HempBridgeCable + cableState(p.rotation % 2 ? 0 : 2, 2, 2).offset
  p.box(-HOUSE.half + 1, y - 1, beam, HOUSE.half - 1, y - 1, beam, B.CedarLog)
  for (const x of [-side, side]) {
    p.box(x, y, beam + 1, x, y, -2, line)
    p.cell(x, y, beam, B.ShipWheel + (p.rotation + 1) % 4)
    p.box(x, x < 0 ? 3 : SHAFT.floor + 2, beam - 1, x, y - 1, beam - 1, B.HempBridgeHanger)
  }
  p.cell(-side, 2, beam - 1, B.FreightCrate)
}

/** Sorting bench, button foundry and crates stand clear of the aisle that leads past the fenced shaft. */
function bankFurniture(p: PrefabBuilder) {
  const wall = HOUSE.half - 1
  p.box(wall, 1, -10, wall, 1, -8, B.CutStone)
  for (const z of [-10, -8]) p.cell(wall, 2, z, B.TinOre)
  p.workspot('mine', wall - 1, -9, [wall, -9], 1)
  p.box(-wall, 1, -10, -wall, 10, -10, B.CutStone)
  p.cell(-wall, 1, -10, B.Furnace)
  p.cell(-wall, 11, -10, B.StoneHalf)
  p.cell(-wall, 1, -9, B.Coal)
  p.workspot('stoke', -wall + 1, -10, [-wall, -10], 1)
  p.box(wall, 1, -15, wall, 1, -13, B.FreightCrate)
  p.cell(wall, 2, -14, B.FreightCrate)
  p.workspot('stock', wall, -12, [wall, -13], 1)
  for (const z of [-9, -17]) {
    p.box(-wall, 6, z, wall, 6, z, B.CedarLog)
    p.cell(0, 5, z, B.HangingLantern)
  }
}
