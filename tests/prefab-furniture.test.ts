import { expect, test } from 'vitest'
import { blocks, isSolid } from '../src/blocks/catalog'
import { Block } from '../src/world/block-ids'
import { blockShapes } from '../src/world/collision-shape'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import { sampleSite } from './helpers/prefab-site'

test('stackable supplies, plinths and tables support their contents at the next cell boundary', () => {
  for (const id of [Block.HayBale, Block.FreightCrate, Block.SplitFirewood, Block.SplitFirewood + 1,
    Block.DiningTable, Block.CeramicJug, Block.SurveyStone, Block.ChartPlinth]) {
    expect(blocks[id].box?.[1][1], blocks[id].name).toBe(1)
  }
})

test('furnishings rest on their supports, leaving seats and chest lids free', () => {
  const misplaced = new Set<string>()
  for (const design of islandPrefabCatalog.designs) for (let i = 0; i < 8; i++) {
    const { site } = sampleSite(design, i)
    const read = (x: number, y: number, z: number) => site.writtenBlock([x, y, z]) ?? Block.Air
    for (const [[x, y, z], id] of site.overview()) {
      if (blocks[id].box?.[0][1] !== 0) continue
      const support = read(x, y - 1, z)
      const shapes = blockShapes(support, [x, y - 1, z], read, true)
      if (!shapes?.length || shapes.some(([, max]) => max[1] >= 1) || blocks[support].plantingSurface) continue
      if (id === Block.MourningBell && isSolid(read(x, y + 1, z))) continue
      misplaced.add(design.id + ' · ' + blocks[id].name + ' / ' + blocks[support].name)
    }
  }
  expect([...misplaced]).toEqual([])
})
