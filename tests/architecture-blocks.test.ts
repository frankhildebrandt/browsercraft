import { expect, test } from 'vitest'
import { craftRecipe, recipes } from '../src/game/crafting'
import { Inventory } from '../src/game/inventory'
import { bodyClear, bodyIntersects, PlayerController } from '../src/game/player'
import { Block, Item, blocks, catalog, itemInfo } from '../src/world/blocks'
import { Slab, architectureBlocks, architecturePlacement, joinedSlab } from '../src/world/architecture-blocks'
import { blockShapes, fenceExtensionBlocked } from '../src/world/collision-shape'
import { AREA, SIZE, cellIndex, columnIndex } from '../src/world/grid'
import type { BlockReader } from '../src/world/grid'
import { meshColumn } from '../src/world/mesher'
import { raycast } from '../src/world/raycast'
import { faceTile } from '../src/world/tiles'
import { packBlockDelta, unpackDelta, validPackedDelta } from '../src/world/voxel-delta'

test('all architecture materials have workable recipes and only canonical items appear in the catalog', () => {
  expect(architectureBlocks).toHaveLength(107)
  for (const block of architectureBlocks) {
    const recipe = recipes.find(entry => entry.result.id === block.id)!
    const pack = new Inventory()
    for (const ingredient of recipe.ingredients) pack.add(ingredient.id, ingredient.count)
    expect(craftRecipe(pack, recipe, 1, 'bench')).toBe('')
    expect(catalog).toContain(block.id)
    for (let facing = 0; facing < 4; facing++) {
      const id = architecturePlacement(block.id, facing)
      expect(blocks[id].drop).toBe(block.id)
      if (id !== block.id) expect(itemInfo(id)).toBeUndefined()
      const address = cellIndex(-16, 600, 15)
      const packed = packBlockDelta(address, id)
      expect(validPackedDelta(packed)).toBe(true)
      expect(unpackDelta(packed)).toMatchObject({ index: address, id })
    }
  }
  const furnace = recipes.find(entry => entry.result.id === Item.Glass)!
  expect(furnace.station).toBe('furnace')
  const inventory = new Inventory()
  inventory.add(Block.Sand, 3)
  inventory.add(Block.Coal, 1)
  expect(craftRecipe(inventory, furnace, 1, 'furnace')).toBe('')
  expect(inventory.count(Item.Glass)).toBe(3)
})

test.each([
  [Block.HoneyClinker, Block.HoneyStairs, Block.HoneyHalf],
  [Block.GraphiteClinker, Block.GraphiteStairs, Block.GraphiteHalf],
  [Block.SandstoneAshlar, Block.SandstoneAshlarStairs, Block.SandstoneAshlarHalf],
  [Block.SlateAshlar, Block.SlateAshlarStairs, Block.SlateAshlarHalf],
  [Block.FlemishBrick, Block.FlemishStairs, Block.FlemishHalf],
  [Block.LimestoneAshlar, Block.LimestoneStairs, Block.LimestoneHalf],
])('masonry family %i matches surfaces and merges both orientations of its halves', (material, stair, slab) => {
  expect(blocks[material].occludes).toBe(true)
  const lower = architecturePlacement(slab, 0)
  const upper = architecturePlacement(slab, 0, { cell: [0, 0, 0], face: [0, -1, 0], read: () => Block.Air })
  expect(lower).toBe(slab + Slab.Lower)
  expect(upper).toBe(slab + Slab.Upper)
  expect(joinedSlab(slab, lower, 1)).toBe(slab + Slab.Full)
  expect(joinedSlab(slab, upper, -1)).toBe(slab + Slab.Full)
  expect(blocks[slab + Slab.Full].dropCount).toBe(2)
  expect(faceTile(architecturePlacement(stair, 3), 0)).toBe(faceTile(material, 0))
  expect(faceTile(upper, 0)).toBe(faceTile(material, 0))
})

test('windows rotate with placement and are solid along the glass', () => {
  const across = architecturePlacement(Block.OakWindow, 1)
  const read: BlockReader = (x, y, z) => x === 0 && y === 0 && z === 0 ? across : Block.Air
  expect(raycast([.1, .6, 2], [0, 0, -1], read)).toBeNull()
  expect(raycast([.5, .6, 2], [0, 0, -1], read)?.cell).toEqual([0, 0, 0])
  expect(bodyClear([.5, 0, .5], read)).toBe(false)
  expect(bodyClear([.08, 0, .5], read)).toBe(true)

  const data = new Uint16Array(AREA * SIZE)
  data[columnIndex(0, 0, 0)] = across
  const [{ glass, land }] = meshColumn(data, [])
  expect(land?.indices.length).toBeGreaterThan(6)
  expect(glass?.indices).toHaveLength(6)
  expect(glass?.positions.filter((_, i) => i % 3 === 0)).toEqual(new Float32Array(4).fill(.5))
})

test('fence rails connect to other materials across a chunk seam and expose clear space between the rails', () => {
  const [x, y, z] = [15, 0, 8]
  const left = new Uint16Array(AREA * SIZE)
  const right = new Uint16Array(AREA * SIZE)
  left[columnIndex(x, y, z)] = Block.LarchFence
  const unlinked = meshColumn(left, [])[0].land!.positions
  right[columnIndex(0, y, z)] = Block.CopperFence
  const linked = meshColumn(left, [undefined, right])[0].land!.positions
  expect(Math.max(...unlinked.filter((_, i) => i % 3 === 0))).toBeCloseTo(15.64)
  expect(Math.max(...linked.filter((_, i) => i % 3 === 0))).toBe(16)
  let neighbor: number = Block.CopperFence
  const read: BlockReader = (bx, by, bz) => by === y && bz === z
    ? bx === x ? Block.LarchFence : bx === x + 1 ? neighbor : Block.Air
    : Block.Air
  expect(blockShapes(Block.LarchFence, [x, y, z], read)).toHaveLength(2)
  expect(raycast([15.77, .34, 7], [0, 0, 1], read)?.block).toBe(Block.LarchFence)
  expect(raycast([15.77, .49, 7], [0, 0, 1], read)).toBeNull()
  neighbor = Block.Air
  expect(blockShapes(Block.LarchFence, [x, y, z], read)).toHaveLength(1)
  expect(fenceExtensionBlocked([16, 0, 8], Block.CopperFence, read, (cell, rail) =>
    bodyIntersects([15.85, 0, 8.52], cell, rail))).toBe(true)
})

test('normal walking climbs half stairs, with full walls and low ceilings still blocking passage', () => {
  const up = architecturePlacement(Block.StoneStairs, 2)
  const climbing = (ceiling: boolean) => {
    const read: BlockReader = (_x, y, z) => y === -1 || (z === -3 && y <= 2) || (ceiling && y === 2) ? Block.Stone
      : z === 0 && y === 0 ? up : Block.Air
    const player = new PlayerController({ position: [.5, 0, 1.7], yaw: 0, pitch: 0 }, read)
    for (let i = 0; i < 60; i++) player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, 1 / 60)
    return player.pose.position
  }
  expect(climbing(false)[2]).toBeCloseTo(-1.7, 2)
  expect(climbing(true)[2]).toBeCloseTo(1.3, 2)
})
