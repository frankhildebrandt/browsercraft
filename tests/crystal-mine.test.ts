import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import mine from '../src/world/prefabs/island/definitions/mountain/mine/verlassene-kristallzeche'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { faceTile } from '../src/world/tiles'

test('a mine rail follows its two axes and keeps its item and texture', () => {
  const z = blocks[Block.MineTrack]
  const x = blocks[Block.MineTrack + 1]
  expect(z.placementState(1)).toBe(x.id)
  expect(x.solid).toBe(false)
  expect(x.drop).toBe(z.id)
  expect(x.parts?.[0][1][0]).toBe(1)
  expect(z.parts?.[0][1][2]).toBe(1)
  expect(faceTile(x.id, 1)).toBe(faceTile(z.id, 1))
})

test('the abandoned crystal mine varies the chambers and leaves a clear rail passage to valuable ore', () => {
  const counts = new Set<number>()
  const depths = new Set<number>()
  const ores = new Set<string | number | undefined>()
  const stores = new Set<string | number | undefined>()
  for (let seed = 0; seed < 40; seed++) {
    const p = new IslandPrefab(mine, [62, 77, -46], seedHash(`Kristallzeche ${seed}`),
      prefabPalette('alpen', mine, seed), () => 74, undefined, seed % 4)
    const d = Number(p.configuration.get('Abstieg'))
    const count = Number(p.configuration.get('Kammern'))
    const far = 4 - p.length
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    counts.add(count)
    depths.add(d)
    ores.add(p.configuration.get('Ader'))
    stores.add(p.configuration.get('Lagerzugang'))
    expect(p.accessPoints).toHaveLength(1)
    for (let z = 1 - p.length; z <= p.length - 4 - d; z++) {
      expect(at(0, 1 - d, z)).toBe(Block.MineTrack + p.rotation % 2)
      expect(at(0, 2 - d, z)).toBe(Block.Air)
    }
    const entries = [far, 0].flatMap(z => [-2, 2].filter(x => at(x, 2 - d, z) === Block.Air))
    expect(entries).toHaveLength(count)
    expect(at(0, 2 - d, -p.length)).toBe(Block.Ore)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot.some(stack => stack.id === Item.Crystal)).toBe(true)
  }
  expect(counts).toEqual(new Set([1, 2, 3]))
  expect(depths).toEqual(new Set([3, 4]))
  expect(ores.size).toBe(3)
  expect(stores.size).toBe(2)
})
