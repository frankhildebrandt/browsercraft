import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

interface SalternFlume {
  gate: number
  pans: number
  banks: number
  rim: number
  lining: number
}

/** Feed an isolated series of lower salt pans from a sealed head basin. */
export function salternFlume(p: PrefabBuilder, { gate, pans, banks, rim, lining }: SalternFlume) {
  const edge = banks + 1
  const rear = gate - 4
  p.box(-edge, -2, rear, edge, 0, gate, rim)
  p.box(-banks, -2, rear + 1, banks, -2, gate - 1, lining)
  p.box(-banks, -1, rear + 1, banks, -1, gate - 1, Block.Water)
  p.box(-banks, 0, rear + 1, banks, 0, gate - 1, Block.Air)
  for (const side of [-1, 1]) p.box(side * edge, 1, rear, side * edge, 1, gate - 1, Block.CopperFence)
  p.box(-edge, 1, rear, edge, 1, rear, Block.CopperFence)
  p.cell(0, -1, gate, Block.WindAshlar)
  p.cell(0, 0, gate, Block.CopperPanel)
  p.cell(0, 1, gate, Block.SalternValve)

  const end = gate + pans * 4 + 1
  for (let z = gate + 1; z <= end; z++) {
    const y = -1 - Math.max(0, Math.floor((z - gate + 1) / 4))
    p.box(-2, y - 1, z, 2, 0, z, rim)
    p.box(0, y, z, 0, 0, z, Block.Air)
    p.cell(0, y - 1, z, lining)
    for (const side of [-1, 1]) p.cell(side * 2, 1, z, Block.CopperFence)
  }
  for (let i = 0; i < pans; i++) {
    const z = gate + 4 + i * 4, y = -2 - i
    p.box(-1, y - 1, z - 1, 1, y - 1, z + 1, i % 2 === 0 ? lining : Block.SaltCrust)
    p.box(-1, y, z - 1, 1, 0, z + 1, Block.Air)
    p.cell(2, 0, z, Block.IvoryTile)
  }
  p.box(-2, -pans - 2, end + 1, 2, 0, end + 1, rim)
  p.box(-2, 1, end + 1, 2, 1, end + 1, Block.CopperFence)
}
