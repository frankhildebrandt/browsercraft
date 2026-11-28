import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { lodgeFloor, lodgeRoof, lodgeSkins, lodgeWalls } from '../toolkit/lodge'

interface Lodge {
  radius: number
  ridge: number
  skin: keyof typeof lodgeSkins
  smokeFlap: boolean
}

/** Lay a hide shell around a clear floor. Extend the ridge for the long council lodges. */
export function hideLodge(p: PrefabBuilder, { radius, ridge, skin, smokeFlap }: Lodge) {
  const wall = radius - 2
  p.place(lodgeFloor, [0, 0, 0], { radius, ridge })
  p.place(lodgeWalls, [0, 1, 0], { radius, ridge })
  p.place(lodgeRoof, [0, 4, 0], { radius, ridge, skin, smokeFlap })

  const porch = ridge + radius + 1
  for (const x of [-2, 2]) {
    p.box(x, 1, porch, x, 4, porch, Block.CedarLog)
    p.cell(x, 3, porch, Block.HideFringe)
  }
  for (let z = ridge + wall; z <= porch; z++) {
    p.box(-2, 4, z, 2, 4, z, z === porch ? Block.HideFringe : lodgeSkins[skin].skin)
    p.box(-1, 0, z, 1, 0, z, Block.CedarBoards)
  }
  p.cell(-2, 1, -ridge, Block.WoodenSeat)
  p.cell(2, 1, -ridge, Block.CeramicJug)
  p.cell(0, 3, -ridge - wall, Block.PaperLantern)
}
