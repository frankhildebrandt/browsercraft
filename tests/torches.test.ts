import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { craftRecipe, recipes } from '../src/game/crafting'
import { Fires } from '../src/game/fire'
import { BlockPlacement } from '../src/game/interaction/block-placement'
import { Inventory } from '../src/game/inventory'
import { Session } from '../src/game/session'
import { Block, Item } from '../src/world/blocks'
import { AREA, cellIndex } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import { meshColumn, miningSurfaces } from '../src/world/mesher'
import { raycast } from '../src/world/raycast'
import { torchLight, torchShape } from '../src/blocks/definitions/basic/torch'
import { glowLight } from '../src/blocks/definitions/basic/glow'
import { torchMount } from '../src/world/torch-mount'
import { torchAnchor, torchWalls, wallTorchDirection } from '../src/world/torch-state'
import { flowingWater, isWater } from '../src/world/water-level'
import { maple, woodVariant } from '../src/world/wood-species'
import { World, validPackedDelta } from '../src/world/world'

const footing: Vec3 = [-1, 72, 0]
const torch: Vec3 = [-1, 73, 0]

function load(world: World) {
  world.acceptData(-1, 0, world.request(-1, 0).revision, world.terrain.generate(-1, 0))
}

test('the offhand uses a torch from the backpack without taking the main slot or consuming it', () => {
  const world = new World('offhand', 'Kiesel', [], undefined, true, undefined, 256, 'oval', 'temperate')
  const session = new Session(world.id, 'Insel', world.seed, 'collect', undefined, { world, fire: new Fires(world) })
  session.toggleTorch()
  expect(session.offhandTorch).toBeUndefined()

  const variant = woodVariant(Block.Torch, maple)
  session.inventory.slots[0] = { id: Block.Stone, count: 1 }
  session.inventory.slots[9] = { id: variant, count: 1 }
  session.toggleTorch()
  expect(session.offhandTorch).toBe(variant)
  expect(session.selectedId).toBe(Block.Stone)
  expect(session.inventory.count(variant)).toBe(1)

  session.toggleTorch()
  expect(session.offhandTorch).toBeUndefined()
  session.toggleTorch()
  session.inventory.consume(9, variant)
  expect(session.offhandTorch).toBeUndefined()
})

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
  expect(new Fires(restored).sources()).toContainEqual({ cell: torch, kind: 'torch', light: torchLight })
  expect(restored.set(...torch, Block.Air)).toBe(true)
  expect(restored.torchesNear(torch, 4)).toEqual([])
})

test('lights follow distant streamed columns and restored block edits', () => {
  const cell: Vec3 = [-79, 202, 34]
  const world = new World('light', 'Kiesel')
  const stream = (realm: World) => realm.acceptData(-5, 2, realm.request(-5, 2).revision, realm.terrain.generate(-5, 2))
  stream(world)
  expect(world.set(...cell, Block.Glow)).toBe(true)
  expect(new Fires(world).sources()).toContainEqual({ cell, kind: 'glow', light: glowLight })

  const replica = new World('replica', world.seed, world.snapshot(), undefined, false)
  stream(replica)
  const fires = new Fires(replica)
  expect(fires.sources()).toContainEqual({ cell, kind: 'glow', light: glowLight })
  replica.remove(-5, 2)
  expect(fires.sources()).toEqual([])
  stream(replica)
  expect(fires.sources()).toContainEqual({ cell, kind: 'glow', light: glowLight })
  replica.refreshReplica([])
  expect(fires.sources()).not.toContainEqual({ cell, kind: 'glow', light: glowLight })
})

test('torches contribute smaller merged shapes to chunk geometry', () => {
  const world = new World('light', 'Kiesel')
  const chunk = world.request(-1, 0)
  world.acceptData(-1, 0, chunk.revision, new Uint16Array(AREA * 80))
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

test.each(torchWalls.map(([dx, dz], side) => ({ dx, dz, side })))(
  'a maple torch keeps the clicked wall and shares its flame position with the light (wall $side)',
  ({ dx, dz, side }) => {
    const session = new Session('walls', 'Walls', 'Kiesel', 'free')
    const { world } = session
    const mapleTorch = woodVariant(Block.Torch, maple)
    session.bar[0] = mapleTorch
    const cell: Vec3 = [0, 74, 0]
    const wall = torchAnchor(cell, side)
    const loadWalls = (realm: World) => {
      for (const [cx, cz] of [[0, 0], [-1, 0], [0, -1]]) {
        realm.acceptData(cx, cz, realm.request(cx, cz).revision, realm.terrain.generate(cx, cz))
      }
    }
    loadWalls(world)
    world.set(...wall, Block.Stone)
    const origin: Vec3 = [.5 - dx * .4, cell[1] + .35, .5 - dz * .4]
    const building = new BlockPlacement(session, { notice: () => {} })
    const hit = raycast(origin, [dx, 0, dz], world.read, 1)!
    const plan = building.plan(hit)
    expect(plan.cell).toEqual(cell)
    expect(building.apply(plan)).toBe(true)
    expect(wallTorchDirection(plan.block)).toBe(side)
    expect(blocks[plan.block]).toMatchObject({ solid: false, drop: mapleTorch, creative: false })

    const { flame, point } = torchShape(side)
    const foot = point([0, 0, 0], true)
    expect(dx * (foot[0] - flame![0]) + dz * (foot[2] - flame![2])).toBeCloseTo(.25, 2)
    const { positions } = miningSurfaces(plan.block, cell, world.read).land!
    const axis = dx ? 0 : 2
    expect(positions.some((value, i) => i % 3 === axis && value === Number(dx + dz > 0))).toBe(true)
    expect(new Fires(world).sources()).toContainEqual({ cell, kind: 'torch', light: torchLight, flame })

    const saved = world.snapshot()
    expect(saved.every(validPackedDelta)).toBe(true)
    const restored = new World('restored-walls', world.seed, saved)
    loadWalls(restored)
    expect(restored.read(...cell)).toBe(plan.block)
    restored.gravity.advance(.1)
    expect(restored.read(...cell)).toBe(plan.block)
    restored.set(...wall, Block.Air)
    expect(restored.gravity.advance(.1)).toBe(true)
    expect(restored.read(...cell)).toBe(mapleTorch)
  })

test('a legacy floating torch mounts to the neighboring wall while a floor torch stays upright', () => {
  const wall = (x: number) => x === -1 ? Block.Stone : Block.Air
  expect(torchMount(Block.Torch, [0, 74, 0], wall)).toBe(0)
  expect(torchMount(Block.Torch, [0, 74, 0], (x, y) => y === 73 ? Block.Stone : wall(x))).toBeUndefined()
  expect(torchMount(Block.DockTorch, [0, 74, 0], wall)).toBeUndefined()
})
