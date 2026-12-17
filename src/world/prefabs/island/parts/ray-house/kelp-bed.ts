import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** Root two crescent-shaped beds of kelp around a clear sightline to the float's striped sounding weight. */
export function kelpBed(p: PrefabBuilder) {
  for (let x = -9; x <= 9; x++) for (let z = 12; z <= 17; z++) {
    const ridge = Math.max(0, 1 - ((x + 4) / 5) ** 2 - ((z - 15) / 3.3) ** 2,
      1 - ((x - 5) / 4) ** 2 - ((z - 15) / 3) ** 2)
    if (!ridge) continue
    const floor = p.ground(x, z), ledge = -10 + Math.round(4 * ridge)
    if (floor >= ledge) continue
    p.box(x, floor + 1, z, x, ledge - 1, z, B.TideLimestone)
    p.cell(x, ledge, z, B.ShellGravel)
    if ((x + z) % 4 === 0) p.cell(x, ledge + 1, z, B.TubeCoral)
  }
  for (const [x, z, top] of [[-8, 15, -3], [-6, 13, -2], [-5, 14, -2], [-4, 15, -3], [-3, 13, -4],
    [-2, 17, -2], [1, 17, -3], [3, 15, -3], [4, 15, -2], [5, 14, -2], [6, 16, -4], [8, 13, -3]]) {
    const floor = p.ground(x, z)
    if (floor >= top - 1) continue
    const stone = Math.max(floor + 1, -6)
    p.box(x, floor + 1, z, x, stone, z, B.TideLimestone)
    p.box(x, stone + 1, z, x, top, z, B.RibbonKelp)
    p.cell(x, stone + 1, z - 1, B.FanCoral)
    p.box(x, p.ground(x, z - 1), z - 1, x, stone, z - 1, B.TideLimestone)
  }
  p.box(0, -2, 16, 0, -1, 16, B.HempBridgeHanger)
  p.box(0, -5, 16, 0, -3, 16, B.CoralCeramic)
  p.cell(0, -4, 16, B.IvoryTile)
  p.cell(0, -6, 16, B.DriftPearl)
}
