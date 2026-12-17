import { expect, test } from 'vitest'
import strand from '../src/world/prefabs/island/definitions/shore/drift'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import cargo from '../src/world/prefabs/island/definitions/shore/drift/verlassene-fracht'
import raft from '../src/world/prefabs/island/definitions/shore/drift/zerbrochenes-floss'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test.each([cargo, raft])('$name varies a salvage layout at a usable landing with supported loot', design => {
  const layouts = new Set<string | number | undefined>()
  const sides = new Set<string | number | undefined>()
  for (let seed = 0; seed < 36; seed++) {
    const p = new IslandPrefab(design, [27, 39, -55], seedHash(`Strandgut ${seed}`),
      prefabPalette('suedsee', design, seed), () => 37, undefined, seed % 4)
    const layout = p.configuration.get('Fundbild')
    const side = p.configuration.get('Fundseite') === 'Links' ? -1 : 1
    layouts.add(layout)
    sides.add(p.configuration.get('Fundseite'))
    expect(p.accessPoints).toHaveLength(1)
    for (let z = -p.length; z <= 0; z++) {
      expect(p.writtenBlock(p.world(0, 0, z))).toBeDefined()
      expect(p.writtenBlock(p.world(0, 1, z))).toBe(Block.Air)
      expect(p.writtenBlock(p.world(0, 2, z))).toBe(Block.Air)
    }
    expect(p.chests).toHaveLength(1)
    const [chest] = p.chests
    const [x, y, z] = chest.at
    expect(y).toBe(p.y + 1)
    expect(p.writtenBlock([x, y - 1, z])).toBeDefined()
    expect(chest.loot).toContainEqual({ id: Block.RopeCoil, count: 1 })
    expect(chest.loot.some(stack => stack.id === (design === cargo ? Item.CopperIngot : Item.Rod))).toBe(true)
    if (layout === 'Unter Segeltuch') {
      expect([Block.CanvasLinen, Block.CanvasOchre]).toContain(p.writtenBlock([x, y + 2, z]))
    }
    if (layout === 'Aufgerissene Seite') {
      expect(p.writtenBlock(p.world(side * p.width, 0, 0))).toBeUndefined()
      expect(p.writtenBlock(p.world(-side * p.width, 0, 0))).toBeDefined()
    }
    if (layout === 'Zwei Fragmente') {
      expect(p.writtenBlock(p.world(0, 0, 1))).toBeUndefined()
      expect(p.writtenBlock(p.world(0, 0, 2))).toBeDefined()
    }
  }
  expect(layouts.size).toBe(3)
  expect(sides.size).toBe(2)
})

test('salvage caches are supported, with room for a player beside the find', () => {
  for (const design of strand) {
    for (let seed = 0; seed < 16; seed++) {
      const p = new IslandPrefab(design, [0, 35, 0], seedHash('Holz ' + seed),
        prefabPalette('suedsee', design, seed), () => 33, undefined, seed % 4)
      expect(p.chests, design.name).toHaveLength(1)
      const [x, y, z] = p.chests[0].at
      expect(p.writtenBlock([x, y - 1, z]), design.name).toBeDefined()
      expect(p.accessPoints.length, design.name).toBeGreaterThan(0)
      expect(p.configuration.get('Fundseite'), design.name).toBeDefined()
      for (let z = -p.length; z <= 0; z++) {
        expect(p.writtenBlock(p.world(0, 1, z)), design.name).toBe(Block.Air)
        expect(p.writtenBlock(p.world(0, 2, z)), design.name).toBe(Block.Air)
      }
    }
  }
})
