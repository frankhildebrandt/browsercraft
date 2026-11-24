import { Block, Item } from '../../../block-ids'
import type { PrefabBuilder } from '../prefab-builder'

interface ReefChamber {
  room: 'depot' | 'garden' | 'shrine'
  damaged: boolean
  pearls: number
  seal?: number
}

/** Enclose a submerged annex while leaving its entrance and interior filled with water. */
export function reefChamber(p: PrefabBuilder, { room, damaged, pearls, seal }: ReefChamber) {
  const { stone, trim } = p.palette
  p.box(-2, 1, 0, 2, 3, 3, stone)
  p.box(-1, 1, 1, 1, 3, 2, Block.Water)
  p.box(0, 1, 0, 0, 2, 0, Block.Water)
  p.box(-2, 4, 0, 2, 4, 3, trim)
  if (damaged) {
    p.box(-1, 4, 1, 0, 4, 2, Block.Water)
    p.cell(-2, 2, 2, Block.Water)
  }
  p.cell(0, 3, 0, Block.ShellRelief)
  switch (room) {
    case 'depot':
      p.cell(0, 1, 0, seal ?? Block.StoneGate + p.rotation % 2)
      p.treasure(0, 1, 2, [{ id: Item.BrinePearl, count: pearls }, { id: Block.CeramicJug, count: 1 }])
      p.cell(-1, 1, 2, Block.DriftPearl)
      break
    case 'garden':
      p.cell(-1, 1, 2, Block.Lanternweed)
      p.cell(1, 1, 2, Block.TideBlossom)
      p.cell(1, 2, 3, Block.TubeCoral)
      break
    case 'shrine':
      p.cell(0, 1, 2, Block.OxidizedCopper)
      p.cell(0, 2, 2, Block.PearlShell)
      p.cell(1, 2, 3, Block.ShellRelief)
      break
  }
}
