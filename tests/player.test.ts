import { expect, test } from 'vitest'
import { PlayerController } from '../src/game/player'
import type { Movement } from '../src/game/player'
import { Block } from '../src/world/blocks'
import { UNKNOWN } from '../src/world/grid'
import type { BlockReader } from '../src/world/grid'

const neutral: Movement = { forward: 0, strafe: 0, jump: false, descend: false, fast: false }
const floor: BlockReader = (_x, y) => y < 1 ? Block.Stone : Block.Air
const playerAt = (read = floor) => new PlayerController({ position: [.5, 1, .5], yaw: 0, pitch: 0 }, read)
const step = (player: PlayerController, input: Partial<Movement> = {}, ticks = 1) => {
  for (let index = 0; index < ticks; index++) player.step({ ...neutral, ...input }, 1 / 60)
}

test('diagonal travel covers the same distance and slides along an unloaded wall', () => {
  const straight = playerAt()
  const diagonal = playerAt()
  step(straight, { forward: 1 }, 60)
  step(diagonal, { forward: 1, strafe: 1 }, 60)
  const distance = (player: PlayerController) => Math.hypot(player.pose.position[0] - .5, player.pose.position[2] - .5)
  expect(distance(straight)).toBeCloseTo(distance(diagonal), 5)

  const next = playerAt((x, y) => x >= 2 ? UNKNOWN : floor(x, y, 0))
  next.flying = true
  step(next, { forward: 1, strafe: 1, fast: true }, 60)
  expect(next.pose.position[0]).toBeCloseTo(1.7, 3)
  expect(next.pose.position[2]).toBeLessThan(-9)
})

test('a jump climbs one voxel and a ceiling stops it', () => {
  const stepWorld: BlockReader = (_x, y, z) => y < 1 || (z <= -1 && y === 1) ? Block.Stone : Block.Air
  const player = playerAt(stepWorld)
  step(player)
  step(player, { forward: 1, jump: true })
  step(player, { forward: 1 }, 48)
  expect(player.pose.position[2]).toBeLessThan(-1.3)
  expect(player.pose.position[1]).toBeCloseTo(2, 3)
  expect(player.grounded).toBe(true)

  const low = playerAt((_x, y) => y < 1 || y >= 3 ? Block.Stone : Block.Air)
  step(low)
  step(low, { jump: true })
  step(low, {}, 4)
  expect(low.pose.position[1]).toBeLessThanOrEqual(1.221)
  step(low, {}, 40)
  expect(low.pose.position[1]).toBeCloseTo(1, 3)
})

test('input in midair does not refresh vertical velocity', () => {
  const regular = playerAt()
  const pressed = playerAt()
  step(regular)
  step(pressed)
  step(regular, { jump: true })
  step(pressed, { jump: true })
  step(pressed, { jump: true }, 35)
  step(regular, {}, 35)
  expect(pressed.pose.position).toEqual(regular.pose.position)
})

test('swimming up and forward lets the player climb onto a dry shore', () => {
  const lake = playerAt((_x, y, z) => {
    if (y < 1 || (z < 0 && y < 4)) return Block.Stone
    return z >= 0 && y < 3 ? Block.Water : Block.Air
  })
  step(lake)
  expect(lake.swimming).toBe(true)
  step(lake, { forward: 1, jump: true }, 72)
  expect(lake.pose.position[2]).toBeLessThan(-.3)
  expect(lake.pose.position[1]).toBeGreaterThanOrEqual(3.999)
})
