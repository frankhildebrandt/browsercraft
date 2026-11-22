import { expect, test } from 'vitest'
import { InteractionSystem } from '../src/game/interaction'
import { INVENTORY_SIZE, STACK_LIMIT } from '../src/game/inventory'
import { Session } from '../src/game/session'
import { Block, Item } from '../src/world/blocks'
import { AREA, HEIGHT, chunkOf, columnIndex, localOf } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'

function setUp(mode: 'free' | 'collect') {
  const session = new Session('interactions', 'Interaction world', 'Seed', mode)
  session.player.teleport({ position: [-1.5, 25, .5], yaw: -Math.PI / 2, pitch: 0 })
  const notices: string[] = []
  const effects: Array<{ cell: Vec3; id: number; placed: boolean }> = []
  const interaction = new InteractionSystem(session, {
    notice: message => notices.push(message), useBench: cell => { session.bench = cell },
    changed: (cell, _face, id, placed) => effects.push({ cell, id, placed }),
    fireChanged: () => {},
  })
  for (const x of [-1, 0]) {
    const column = session.world.request(x, 0)
    session.world.acceptData(x, 0, column.revision, new Uint16Array(AREA * HEIGHT))
  }
  function set(x: number, y: number, z: number, id: number) {
    const data = session.world.columns.get(`${chunkOf(x)},0`)!.data!
    data[columnIndex(localOf(x), y, z)] = id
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

test('normal use checks a placed bench while forced placement consumes only the selected stack', () => {
  const { session, set, action, interaction } = setUp('collect')
  set(1, 26, 0, Block.Bench)
  session.inventory.add(Block.Boards, 2)
  action('place')
  expect(session.hasBench).toBe(true)
  expect(session.inventory.count(Block.Boards)).toBe(2)
  interaction.reset()
  action('place', 1, true)
  expect(session.world.read(0, 26, 0)).toBe(Block.Boards)
  expect(session.inventory.count(Block.Boards)).toBe(1)
  session.player.pose.position[0] -= 10
  expect(session.hasBench).toBe(false)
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
