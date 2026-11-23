import { expect, test } from 'vitest'
import { InteractionSystem } from '../src/game/interaction'
import { bodyClear, PlayerController } from '../src/game/player'
import { Session } from '../src/game/session'
import { Block } from '../src/world/blocks'
import { architecturePlacement, architectureStates, toggledGate } from '../src/world/architecture-blocks'
import { blockShapes } from '../src/world/collision-shape'
import { AREA, SURFACE_HEIGHT } from '../src/world/grid'
import type { BlockReader, Vec3 } from '../src/world/grid'

test('aligned gates keep their fence connections when opening and allow passage only when open', () => {
  const at: Vec3 = [0, 0, 0]
  let gate: number = Block.OakGate
  const read: BlockReader = (x, y, z) => y === 0 && z === 0
    ? x === 0 ? gate : Math.abs(x) === 1 ? Block.CopperFence : Block.Air
    : Block.Air
  expect(architecturePlacement(Block.OakGate, 1, { cell: at, face: [0, 1, 0], read })).toBe(gate)
  expect(blockShapes(Block.CopperFence, [1, 0, 0], read)).toHaveLength(2)
  expect(bodyClear([.5, 0, .5], read)).toBe(false)
  gate = toggledGate(gate)!
  expect(architectureStates.get(gate)?.open).toBe(true)
  expect(bodyClear([.5, 0, .5], read)).toBe(true)
  expect(blockShapes(Block.CopperFence, [1, 0, 0], read)).toHaveLength(2)
  expect(toggledGate(gate)).toBe(Block.OakGate)
})

test('the player climbs a ladder column, steps onto the landing and can descend', () => {
  const ladder = architecturePlacement(Block.IronLadder, 2)
  const read: BlockReader = (_x, y, z) => y < 0 || (z <= -1 && y < 4) ? Block.Stone
    : z === 0 && y < 4 ? ladder : Block.Air
  const player = new PlayerController({ position: [.5, 0, 1.4], yaw: 0, pitch: 0 }, read)
  const move = (forward = 0) => player.step({ forward, strafe: 0, jump: false, descend: false, fast: false }, 1 / 60)
  for (let tick = 0; tick < 90; tick++) move(1)
  expect(player.pose.position[1]).toBeGreaterThanOrEqual(4 - .001)
  expect(player.pose.position[2]).toBeLessThan(-.3)
  player.teleport({ position: [.5, 3, .33], yaw: 0, pitch: 0 })
  for (let tick = 0; tick < 30; tick++) move(-1)
  expect(player.pose.position[1]).toBeCloseTo(1.75, 1)
  expect(player.pose.position[2]).toBeCloseTo(.33, 3)
})

function yard() {
  const session = new Session('yard', 'Bauhof', 'Kiesel', 'free')
  const { world } = session
  world.acceptData(0, 0, world.request(0, 0).revision, new Uint16Array(AREA * SURFACE_HEIGHT))
  return session
}

test('ladder placement uses the selected wall face and preserves orientation when stacked', () => {
  const session = yard()
  const { player, world } = session
  player.teleport({ position: [2.4, 25, .5], yaw: Math.PI / 2, pitch: 0 })
  session.assign(0, Block.OakLadder)
  world.set(0, 26, 0, Block.Stone)
  const interaction = new InteractionSystem(session, { notice() {}, changed() {}, fireChanged() {}, useStation() {} })
  interaction.step({ mine: false, place: true, force: false, interact: true }, .25)
  const lower = world.read(1, 26, 0)
  expect(lower).toBe(Block.OakLadder + 1)
  const upper: Vec3 = [1, 27, 0]
  expect(architecturePlacement(Block.CopperLadder, 3, { cell: upper, face: [0, 1, 0], read: world.read }))
    .toBe(Block.CopperLadder + 1)

  session.player.teleport({ position: [3.5, 26, .5], yaw: 0, pitch: -1.4 })
  world.set(3, 25, 0, Block.Stone)
  interaction.step({ mine: false, place: false, force: false }, .25)
  expect(interaction.placement).toBe('Die Leiter braucht eine feste Seitenwand.')
})

test('using a gate is a single action and closing checks its occupied collision shapes', () => {
  const session = yard()
  const { player, world } = session
  world.set(0, 25, 0, Block.IronGate)
  player.teleport({ position: [.5, 25, 2], yaw: 0, pitch: -.55 })
  let occupied = false
  const notices: string[] = []
  const interaction = new InteractionSystem(session, {
    notice: message => notices.push(message), changed() {}, fireChanged() {}, useStation() {}, occupied: () => occupied,
  })
  const use = { mine: false, place: true, force: false, interact: true }
  interaction.step(use, .25)
  expect(world.read(0, 25, 0)).toBe(Block.IronGate + 2)
  player.teleport({ position: [.06, 25, 2], yaw: 0, pitch: -.55 })
  interaction.step({ ...use, interact: false }, .25)
  expect(world.read(0, 25, 0)).toBe(Block.IronGate + 2)
  occupied = true
  interaction.step(use, .25)
  expect(notices).toContain('Das Zauntor ist blockiert.')
  expect(world.read(0, 25, 0)).toBe(Block.IronGate + 2)
  occupied = false
  interaction.step(use, .25)
  expect(world.read(0, 25, 0)).toBe(Block.IronGate)
})
