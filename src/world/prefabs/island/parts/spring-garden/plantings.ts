import { Block } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'

export type GardenLayout = 'Kreuzachsen' | 'Wechselnde Höfe' | 'Spiegelhöfe'

/** Keep both banks walkable and vary the location of garden paths, beds and shade trees. */
export function gardenPlantings(p: IslandPrefab, { layout, beds }: { layout: GardenLayout; beds: number }) {
  const { width: w } = p
  if (layout === 'Kreuzachsen') p.box(-w, 0, 3, w, 0, 3, Block.BasinMosaic)
  for (const bank of [-1, 1]) {
    const edge = bank * w, tree = bank * (w - 1)
    const path = layout === 'Wechselnde Höfe' ? bank * 2 : 3
    p.box(bank * 3, 0, path, edge, 0, path, Block.BasinMosaic)
    if (layout === 'Spiegelhöfe') p.box(edge, 0, -1, edge, 0, 2, Block.WaveCarving)
    for (let row = 0; row < beds / 2; row++) {
      const z = row + (layout === 'Wechselnde Höfe' && bank < 0 ? -2 : -1)
      const x = bank * (w - (row % 2 || z === 0 ? 2 : 1))
      p.cell(x, 0, z, Block.SpringLoam)
      p.cell(x - bank, 0, z, Block.SpringLoam)
      p.cell(x, 1, z, row % 2 ? Block.BogFern : Block.ThornPearBush)
    }
    p.cell(tree, 0, 0, Block.SpringLoam)
    p.box(tree, 1, 0, tree, 3, 0, Block.AcaciaLog)
    p.box(tree - 1, 4, -1, tree + 1, 4, 1, Block.AcaciaLeaves)
    p.box(tree - 1, 3, 0, tree + 1, 3, 0, Block.AcaciaLeaves)
    p.cell(tree, 3, 0, Block.AcaciaLog)
    if (layout === 'Spiegelhöfe') p.cell(tree, 5, 0, Block.AcaciaLeaves)
  }
}
