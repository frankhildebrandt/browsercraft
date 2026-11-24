import { Block } from '../../../block-ids'
import type { PrefabBuilder } from '../prefab-builder'

interface SluiceAndBasin { covered: boolean; double: boolean; sill: number }

/** Hold water below the service floor until the sluice opens to the seaward settling basin. */
export function sluiceAndBasin(p: PrefabBuilder, { covered, double, sill }: SluiceAndBasin) {
  p.box(-2, -2, -4, 2, 0, 0, sill)
  p.box(-1, -1, -3, 1, -1, -1, Block.Water)
  p.cell(0, 0, -1, Block.CopperGrille)
  p.cell(0, -1, 0, Block.WindAshlar)
  p.cell(0, 0, 0, Block.CopperPanel)
  p.cell(0, 1, 0, Block.SalternValve)

  const end = double ? 7 : 5
  for (let z = 1; z <= end; z++) {
    for (const x of [-2, -1, 0, 1, 2]) p.post(x, -2, z, sill)
  }
  p.box(-2, -3, 1, 2, 0, end, sill)
  p.box(0, -1, 1, 0, 0, 2, Block.Air)
  if (covered) p.box(0, 0, 1, 0, 0, 2, Block.CopperGrille)
  settlingBasin(p, 3, 4)
  if (double) {
    p.box(0, -2, 5, 0, -1, 5, Block.Air)
    settlingBasin(p, 6, 6)
  }
}

/** Leave a lower pocket for water with a solid floor and raised banks. */
function settlingBasin(p: PrefabBuilder, start: number, end: number) {
  p.box(-1, -3, start, 1, -3, end, Block.BasinMosaic)
  p.box(-1, -2, start, 1, 0, end, Block.Air)
}
