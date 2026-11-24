import { expect, test } from 'vitest'
import { craftRecipe, recipes } from '../src/game/crafting'
import { InteractionSystem } from '../src/game/interaction'
import { INVENTORY_SIZE, STACK_LIMIT } from '../src/game/inventory'
import { Session } from '../src/game/session'
import { Block, Item } from '../src/world/blocks'
import { writeColumnVoxel } from '../src/world/column-voxels'
import { AREA, HEIGHT, chunkOf, localOf } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import { foodForBiome } from '../src/world/foods'

function setUp(mode: 'free' | 'collect') {
  const session = new Session('interactions', 'Interaction world', 'Seed', mode)
  session.player.teleport({ position: [-1.5, 25, .5], yaw: -Math.PI / 2, pitch: 0 })
  const notices: string[] = []
  const effects: Array<{ cell: Vec3; id: number; placed: boolean }> = []
  const interaction = new InteractionSystem(session, {
    notice: message => notices.push(message), useStation: cell => { session.station = cell },
    changed: (cell, _face, id, placed) => effects.push({ cell, id, placed }),
    fireChanged: () => {},
  })
  for (const x of [-1, 0]) {
    const column = session.world.request(x, 0)
    session.world.acceptData(x, 0, column.revision, new Uint16Array(AREA * HEIGHT))
  }
  function set(x: number, y: number, z: number, id: number) {
    const column = session.world.columns.get(`${chunkOf(x)},0`)!
    writeColumnVoxel({ ...column, data: column.data! }, localOf(x), y, z, id)
  }
  function action(kind: 'mine' | 'place', count = 1, force = false) {
    for (let tick = 0; tick < count; tick++) interaction.step({ mine: kind === 'mine', place: kind === 'place', force }, 1 / 60)
  }
  return { session, interaction, notices, effects, set, action }
}

test('a full inventory leaves the block and quantities unchanged', () => {
  const { session, notices, set, action } = setUp('collect')
  set(0, 26, 0, Block.Earth)
  session.inventory.slots = Array.from({ length: INVENTORY_SIZE }, () => ({ id: Block.Sand, count: STACK_LIMIT }))
  const before = session.inventory.snapshot()
  action('mine', 40)
  expect(session.world.read(0, 26, 0)).toBe(Block.Earth)
  expect(session.world.snapshot()).toHaveLength(0)
  expect(session.inventory.snapshot()).toEqual(before)
  expect(notices).toEqual(['Inventar voll. Der Block bleibt erhalten.'])
})

test('forage can be harvested by hand, stacks, and stays intact when the inventory is full', () => {
  const food = foodForBiome.get('mediterran')!
  const { session, notices, interaction, set, action } = setUp('collect')
  set(0, 26, 0, food.block)
  session.inventory.slots.fill({ id: Block.Sand, count: STACK_LIMIT })
  action('mine', 30)
  expect(session.world.read(0, 26, 0)).toBe(food.block)
  expect(session.inventory.count(food.item)).toBe(0)
  expect(notices).toContain('Inventar voll. Der Block bleibt erhalten.')

  session.inventory.slots[0] = { id: food.item, count: 2 }
  interaction.reset()
  action('mine', 30)
  expect(session.world.read(0, 26, 0)).toBe(Block.Air)
  expect(session.inventory.slots[0]).toEqual({ id: food.item, count: 3 })
  expect(notices).toContain('Oliven eingesammelt.')
})

test('an expedition lens yields its prism and the same prism can build a new lamp at a bench', () => {
  const { session, notices, set, action } = setUp('collect')
  set(0, 26, 0, Block.Sunlens)
  action('mine', 30)
  expect(session.world.read(0, 26, 0)).toBe(Block.Air)
  expect(session.inventory.count(Item.Sunprism)).toBe(1)
  expect(session.inventory.count(Block.Sunlens)).toBe(0)
  expect(notices).toContain('Sonnenprisma eingesammelt.')
  session.inventory.add(Item.CopperIngot, 1)
  const recipe = recipes.find(recipe => recipe.result.id === Block.Sunlens)!
  expect(craftRecipe(session.inventory, recipe, 1)).toMatch(/Werkbank/)
  expect(craftRecipe(session.inventory, recipe, 1, 'bench')).toBe('')
  expect(session.inventory.count(Item.Sunprism)).toBe(0)
  expect(session.inventory.count(Block.Sunlens)).toBe(1)
})

test('a tide prism switches its light and saves the active state through ordinary block edits', () => {
  const { session, interaction, set, action } = setUp('collect')
  const cell: Vec3 = [0, 26, 0]
  set(...cell, Block.TidePrism)
  expect(session.world.read(...cell)).toBe(Block.TidePrism)
  action('place')
  expect(session.world.read(...cell)).toBe(Block.LitTidePrism)
  expect(session.world.snapshot()).toHaveLength(1)
  expect(session.island.fire.sources().some(source => source.cell.every((value, axis) => value === cell[axis]))).toBe(true)
  interaction.reset()
  action('place')
  expect(session.world.read(...cell)).toBe(Block.TidePrism)
  expect(session.island.fire.sources().some(source => source.cell.every((value, axis) => value === cell[axis]))).toBe(false)
})

test('seam placement updates the neighboring world cell and protects the player body', () => {
  const { session, set, action, notices, effects, interaction } = setUp('free')
  session.select(1)
  set(0, 26, 0, Block.Stone)
  action('place')
  expect(session.world.read(-1, 26, 0)).toBe(Block.Boards)
  expect(effects).toEqual([{ cell: [-1, 26, 0], id: Block.Boards, placed: true }])
  interaction.reset()
  action('place')
  expect(session.world.read(-2, 26, 0)).toBe(Block.Air)
  expect(notices).toContain('Du stehst im Bauplatz.')
  action('mine')
  expect(session.world.read(-1, 26, 0)).toBe(Block.Air)
})

test('slabs placed on a side use the hit height and can be joined and recovered in collect mode', () => {
  const { session, interaction, set, action, notices } = setUp('collect')
  set(1, 26, 0, Block.Stone)
  session.inventory.add(Block.OakHalf, 2)
  action('place')
  expect(session.world.read(0, 26, 0)).toBe(Block.OakHalf + 1)
  expect(session.inventory.count(Block.OakHalf)).toBe(1)

  session.player.teleport({ position: [.5, 23.5, .5], yaw: 0, pitch: 1.4 })
  interaction.reset()
  interaction.aim()
  expect(interaction.preview).toEqual({ cell: [0, 26, 0], block: Block.OakHalf + 2, allowed: true })
  action('place')
  expect(session.world.read(0, 26, 0)).toBe(Block.OakHalf + 2)
  expect(session.inventory.count(Block.OakHalf)).toBe(0)

  session.inventory.slots.fill({ id: Block.OakHalf, count: STACK_LIMIT })
  session.inventory.slots[0] = { id: Block.OakHalf, count: STACK_LIMIT - 1 }
  interaction.reset()
  action('mine', 40)
  expect(notices).toContain('Inventar voll. Der Block bleibt erhalten.')
  expect(session.world.read(0, 26, 0)).toBe(Block.OakHalf + 2)
  expect(session.inventory.slots[0]?.count).toBe(STACK_LIMIT - 1)

  session.inventory.slots[0] = { id: Block.OakHalf, count: STACK_LIMIT - 2 }
  interaction.reset()
  action('mine', 40)
  expect(session.world.read(0, 26, 0)).toBe(Block.Air)
  expect(session.inventory.slots[0]?.count).toBe(STACK_LIMIT)
})

test('normal use checks a placed bench while forced placement consumes only the selected stack', () => {
  const { session, set, action, interaction } = setUp('collect')
  set(1, 26, 0, Block.Bench)
  session.inventory.add(Block.Boards, 2)
  action('place')
  expect(session.activeStation).toBe('bench')
  expect(session.inventory.count(Block.Boards)).toBe(2)
  interaction.reset()
  action('place', 1, true)
  expect(session.world.read(0, 26, 0)).toBe(Block.Boards)
  expect(session.inventory.count(Block.Boards)).toBe(1)
  session.player.pose.position[0] -= 10
  expect(session.activeStation).toBeUndefined()
})

test('tool choice and release reset the same mining target, and stone unlocks ore', () => {
  const { session, set, action, notices, interaction } = setUp('collect')
  set(0, 26, 0, Block.Ore)
  session.inventory.add(Item.WoodPick, 1)
  session.inventory.add(Item.StonePick, 1)
  action('mine')
  expect(notices).toContain('Benötigt Steinspitzhacke.')
  session.select(1)
  interaction.reset()
  action('mine', 20)
  expect(interaction.progress).toBeGreaterThan(0)
  interaction.stopMining()
  action('mine', 20)
  expect(session.world.read(0, 26, 0)).toBe(Block.Ore)
  action('mine', 23)
  expect(session.world.read(0, 26, 0)).toBe(Block.Air)
  expect(session.inventory.count(Item.Crystal)).toBe(1)
})

test('wood mines iron and copper while stone unlocks titanium and yields a diamond', () => {
  const { session, set, action, notices, interaction } = setUp('collect')
  session.inventory.add(Item.WoodPick, 1)
  session.inventory.add(Item.StonePick, 1)
  for (const id of [Block.IronOre, Block.CopperOre]) {
    set(0, 26, 0, id)
    interaction.reset()
    action('mine', 90)
    expect(session.world.read(0, 26, 0)).toBe(Block.Air)
    expect(session.inventory.count(id)).toBe(1)
  }
  for (const [id, drop] of [[Block.TitaniumOre, Block.TitaniumOre], [Block.DiamondOre, Item.Diamond]]) {
    set(0, 26, 0, id)
    interaction.reset()
    session.select(0)
    action('mine', 1)
    expect(notices.at(-1)).toBe('Benötigt Steinspitzhacke.')
    expect(session.world.read(0, 26, 0)).toBe(id)
    interaction.reset()
    session.select(1)
    action('mine', 90)
    expect(session.world.read(0, 26, 0)).toBe(Block.Air)
    expect(session.inventory.count(drop)).toBe(1)
  }
})

test('metal picks mine the same rock faster than stone and keep their level requirements', () => {
  const progress = [Item.StonePick, Item.CopperPick, Item.IronPick, Item.TitaniumPick].map(id => {
    const { session, set, action, interaction } = setUp('collect')
    set(0, 26, 0, Block.DiamondOre)
    expect(session.inventory.add(id, 1)).toBe(true)
    action('mine', 5)
    return interaction.progress
  })
  expect(progress[0]).toBeGreaterThan(0)
  expect(progress.every((value, index) => !index || value > progress[index - 1])).toBe(true)
})

test('lava remains in place, hurts survival players and can be removed in free building', () => {
  const survival = setUp('collect')
  const creative = setUp('free')
  for (const { set, session } of [survival, creative]) {
    set(0, 26, 0, Block.Lava)
    session.world.gravity.wake(0, 26, 0)
    session.world.gravity.advance(1)
    expect(session.world.read(0, 26, 0)).toBe(Block.Lava)
    session.player.teleport({ position: [-.08, 26.2, .5], yaw: 0, pitch: 0 })
    expect(session.inLava).toBe(true)
    session.stepHazards(1)
    session.player.teleport({ position: [-1.5, 25, .5], yaw: -Math.PI / 2, pitch: 0 })
  }
  expect(survival.session.offshore.health).toBe(64)
  expect(creative.session.offshore.health).toBe(100)
  survival.action('mine')
  creative.action('mine')
  expect(survival.session.world.read(0, 26, 0)).toBe(Block.Lava)
  expect(creative.session.world.read(0, 26, 0)).toBe(Block.Air)
})

test.each([
  ['axe', Item.Axe, Block.Log],
  ['shovel', Item.Shovel, Block.Earth],
] as const)('a selected %s speeds up its material without unlocking stone', (_name, tool, block) => {
  const { session, set, action, interaction, notices } = setUp('collect')
  const ticks = block === Block.Log ? 17 : 12
  set(0, 26, 0, block)
  action('mine', ticks)
  expect(session.world.read(0, 26, 0)).toBe(block)

  session.inventory.add(tool, 1)
  interaction.reset()
  action('mine', ticks)
  expect(session.world.read(0, 26, 0)).toBe(Block.Air)
  expect(session.inventory.count(block)).toBe(1)

  set(0, 26, 0, Block.Stone)
  interaction.reset()
  action('mine', 90)
  expect(session.world.read(0, 26, 0)).toBe(Block.Stone)
  expect(notices).toContain('Benötigt Holzspitzhacke.')
})

test('a hoe tills exposed meadow from above and keeps the tool', () => {
  const { session, set, action, interaction } = setUp('collect')
  session.inventory.add(Item.Hoe, 1)
  set(0, 26, 0, Block.Meadow)
  action('place')
  expect(session.world.read(0, 26, 0)).toBe(Block.Meadow)

  session.player.teleport({ position: [.5, 28, .5], yaw: 0, pitch: -1.5 })
  set(0, 27, 0, Block.Boards)
  interaction.reset()
  action('place')
  expect(session.world.read(0, 26, 0)).toBe(Block.Meadow)

  set(0, 27, 0, Block.Air)
  interaction.reset()
  action('place')
  expect(session.world.read(0, 26, 0)).toBe(Block.TilledEarth)
  expect(session.inventory.count(Item.Hoe)).toBe(1)
})

test('the selected firestarter lights a placed campfire and a modified use extinguishes it', () => {
  const { session, set, action, interaction } = setUp('free')
  set(1, 26, 0, Block.Stone)
  expect(session.assign(0, Block.Campfire)).toBe(true)
  action('place')
  expect(session.world.read(0, 26, 0)).toBe(Block.Campfire)
  expect(session.fire.has([0, 26, 0])).toBe(false)

  expect(session.assign(0, Item.Firestarter)).toBe(true)
  interaction.reset()
  action('place')
  expect(session.fire.has([0, 26, 0])).toBe(true)
  interaction.reset()
  action('place', 25, true)
  expect(session.fire.has([0, 26, 0])).toBe(false)
  expect(session.world.read(0, 26, 0)).toBe(Block.Campfire)
})
