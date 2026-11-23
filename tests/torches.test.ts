import { expect, test } from 'vitest'
import { craftRecipe, recipes } from '../src/game/crafting'
import { Fires } from '../src/game/fire'
import { Inventory } from '../src/game/inventory'
import { Block, Item } from '../src/world/blocks'
import { cellIndex } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import { meshColumn } from '../src/world/mesher'
import { flowingWater, isWater } from '../src/world/water-level'
import { World, validPackedDelta } from '../src/world/world'

const footing: Vec3 = [-1, 72, 0]
const torch: Vec3 = [-1, 73, 0]

function load(world: World) {
  world.acceptData(-1, 0, world.request(-1, 0).revision, world.terrain.generate(-1, 0))
}

test('craftable torches survive saving, light the area and can be removed without losing legacy deltas', () => {
  const inventory = new Inventory()
  inventory.add(Item.Rod, 1)
  inventory.add(Block.Boards, 1)
  const recipe = recipes.find(entry => entry.result.id === Block.Torch)!
  expect(craftRecipe(inventory, recipe, 1)).toBe('')
  expect(inventory.count(Block.Torch)).toBe(2)
  const world = new World('light', 'Kiesel')
  load(world)
  expect(world.set(...footing, Block.Stone)).toBe(true)
  expect(world.set(...torch, Block.Torch)).toBe(true)
  const saved = world.snapshot()
  expect([...saved]).toContain(cellIndex(...footing) * 16 + Block.Stone)
  expect([...saved].every(validPackedDelta)).toBe(true)

  const restored = new World('restored', world.seed, saved)
  load(restored)
  expect(restored.read(...torch)).toBe(Block.Torch)
  expect(new Fires(restored).sources()).toContainEqual({ cell: torch, kind: 'torch' })
  expect(restored.set(...torch, Block.Air)).toBe(true)
  expect(restored.torchesNear(torch, 4)).toEqual([])
})

test('lights follow distant streamed columns and restored block edits', () => {
  const cell: Vec3 = [-79, 202, 34]
  const world = new World('light', 'Kiesel')
  const stream = (realm: World) => realm.acceptData(-5, 2, realm.request(-5, 2).revision, realm.terrain.generate(-5, 2))
  stream(world)
  expect(world.set(...cell, Block.Glow)).toBe(true)
  expect(new Fires(world).sources()).toContainEqual({ cell, kind: 'glow' })

  const replica = new World('replica', world.seed, world.snapshot(), undefined, false)
  stream(replica)
  const fires = new Fires(replica)
  expect(fires.sources()).toContainEqual({ cell, kind: 'glow' })
  replica.remove(-5, 2)
  expect(fires.sources()).toEqual([])
  stream(replica)
  expect(fires.sources()).toContainEqual({ cell, kind: 'glow' })
  replica.refreshReplica([])
  expect(fires.sources()).not.toContainEqual({ cell, kind: 'glow' })
})

test('torches contribute smaller merged shapes to chunk geometry', () => {
  const world = new World('light', 'Kiesel')
  load(world)
  world.set(...torch, Block.Torch)
  const mesh = meshColumn(world.meshData(-1, 0)!, [], -1, 0).find(section => section.y === 64)?.land
  expect(mesh?.positions.length).toBeGreaterThan(0)
  expect(Math.max(...mesh!.positions.filter((_, index) => index % 3 === 0))).toBeLessThan(16)
})

test('new lights and dock trim never alias existing water levels', () => {
  for (const id of [Block.Torch, Block.DockTorch, Block.DockTimber, Block.DockStone]) expect(isWater(id)).toBe(false)
  const world = new World('mixed', 'Kiesel')
  load(world)
  expect(world.writeFlow(-2, 73, 0, flowingWater(34))).toBe(true)
  expect(world.set(...torch, Block.Torch)).toBe(true)
  const restored = new World('restore-mixed', 'Kiesel', world.snapshot())
  load(restored)
  expect(restored.voxelAt(-2, 73, 0)).toBe(flowingWater(34))
  expect(restored.read(...torch)).toBe(Block.Torch)
})
