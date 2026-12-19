import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { Side, turned } from '../../drawing/bearings'

const arms = [[1, 0], [-1, 0], [0, -1]] as const
const BODY = 3

/** A foil-wrapped lander on thin legs whose three cables listen to the ground around it. */
export function seismometer(p: PrefabBuilder) {
  for (const x of [-2, 2]) for (const z of [-2, 2]) {
    p.cell(x, 1, z, B.IronCasement)
    p.box(x, 2, z, x, BODY, z, B.IronFence)
  }
  p.box(-2, BODY + 1, -2, 2, BODY + 1, 2, B.TinPlate)
  p.box(-1, BODY, -1, 1, BODY, 1, B.BeatenCopper)
  p.box(0, 1, 0, 0, BODY - 1, 0, B.EngineCasting)
  canopy(p)
  for (const [dx, dz] of arms) cable(p, dx, dz)
}

/** A small pyramid roof with the aerial and its signal light on top. */
function canopy(p: PrefabBuilder) {
  const y = BODY + 2
  p.box(-1, y, -1, 1, y, 1, B.FunnelPlate)
  p.box(-1, y, 2, 1, y, 2, turned(p, B.SheetPitch, Side.back))
  p.box(-1, y, -2, 1, y, -2, turned(p, B.SheetPitch, Side.front))
  p.box(2, y, -1, 2, y, 1, turned(p, B.SheetPitch, Side.left))
  p.box(-2, y, -1, -2, y, 1, turned(p, B.SheetPitch, Side.right))
  p.box(0, y + 1, 0, 0, y + 3, 0, B.IronFence)
  p.cell(0, y + 4, 0, B.FrostBeacon)
}

/** A cable in the dust that ends at a probe with its own small light. */
function cable(p: PrefabBuilder, dx: number, dz: number) {
  p.box(dx, 0, dz, dx * 4, 0, dz * 4, B.HullPlate)
  p.cell(dx * 5, 1, dz * 5, B.WeatherGlass)
}
