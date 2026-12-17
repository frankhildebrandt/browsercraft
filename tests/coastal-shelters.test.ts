import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import shelters from '../src/world/prefabs/island/definitions/shore/shore-pavilion'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('shore shelters have a dry inland approach, open walking lane and usable furnishings', () => {
  const fittings = [Block.DiningTable, Block.WoodenSeat, Block.WindCloth, Block.ShipBell, Block.Furnace,
    Block.MarketScale, Block.WickerChair, Block.MourningBell, Block.AmberAbbeyWindow]
  for (const [index, design] of shelters.entries()) {
    const variants = new Set<string>()
    for (let i = 0; i < 12; i++) {
      const rotation = i % 4
      const surface = (x: number, z: number) => [z, -x, -z, x][rotation] < 4 ? 33 : 28
      const p = new IslandPrefab(design, [0, 34, 0], seedHash('Ufer ' + i), prefabPalette('mediterran', design, i),
        surface, undefined, rotation)
      const blocks = [...p.overview()]
      expect(p.accessPoints.some(({ at: [x, y, z] }) => [z, -x, -z, x][rotation] < 0 && y > 30), design.name).toBe(true)
      expect(blocks.some(([, id]) => id === fittings[index] + (index === 6 ? rotation : 0)), design.name).toBe(true)
      expect(p.chests, design.name).toHaveLength(1)
      for (let z = -2; z <= 2; z++) for (const y of [1, 2]) {
        expect(p.writtenBlock(p.world(0, y, z)), design.name).toBe(Block.Air)
      }
      variants.add(JSON.stringify([...p.configuration]))
    }
    expect(variants.size, design.name).toBeGreaterThan(1)
  }
})
