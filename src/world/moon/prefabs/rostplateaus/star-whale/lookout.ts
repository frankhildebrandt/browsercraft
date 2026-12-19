import { Block as B } from '../../../../block-ids'
import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'
import { earthwardChair, Side, turned } from '../../drawing/bearings'

const MAST = { x: 4, z: 13, top: 12 } as const

/** The geologist's ladder climbs a mast inside the skull, out of the blowhole and onto the forehead. */
export function lookout(p: IslandPrefab) {
  const { x, z, top } = MAST
  p.box(x - 1, 1, z - 1, x - 1, top + 2, z, B.Air)
  p.box(x, 1, z, x, top - 1, z, B.LarchLog)
  p.box(x - 1, 1, z, x - 1, top, z, turned(p, B.LarchLadder, Side.right))
  p.cell(x - 1, 1, z + 1, B.FreightCrate)
  p.cell(x - 1, 2, z + 1, B.CopperLantern)
  earthwardChair(p, -1, 14, z)
  p.cell(1, 14, z - 1, B.SurveyStone)
}
