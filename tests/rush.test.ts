import { expect, test } from 'vitest'
import { PlayerController } from '../src/game/player'
import { Block } from '../src/world/block-ids'
import type { BlockReader, Vec3 } from '../src/world/grid'

const still = { forward: 0, strafe: 0, jump: false, descend: false, fast: false }

function runner(read: BlockReader) {
  const player = new PlayerController({ position: [.5, 1, .5], yaw: 0, pitch: 0 }, read)
  player.step(still, 1 / 60)
  return { player, run: (seconds: number) => { for (let past = 0; past < seconds; past += 1 / 60) player.step(still, 1 / 60) } }
}

const ground: BlockReader = (_x, y) => y < 1 ? Block.Stone : Block.Air
const goal: Vec3 = [.5, 1, -14.5]

test('a charge carries the character to the side of its foe in well under a second and stops there', () => {
  const { player, run } = runner(ground)
  player.rush(goal, 2)
  run(.8)
  const [x, y, z] = player.pose.position
  expect(x).toBeCloseTo(.5, 1)
  expect(y).toBeCloseTo(1, 1)
  expect(z).toBeLessThan(-12)
  expect(z).toBeGreaterThan(-13.2)
  run(.5)
  expect(player.pose.position[2]).toBeCloseTo(z, 1)
})

test('a charge climbs a low ledge, ends at a wall and never moves a flying builder', () => {
  const ledge = runner((_x, y, z) => y < 1 || y === 1 && z <= -6 ? Block.Stone : Block.Air)
  ledge.player.rush([.5, 2, -14.5], 2)
  ledge.run(1.6)
  expect(ledge.player.pose.position[1]).toBeCloseTo(2, 1)
  expect(ledge.player.pose.position[2]).toBeLessThan(-6)
  const wall = runner((_x, y, z) => y < 1 || z <= -6 ? Block.Stone : Block.Air)
  wall.player.rush(goal, 2)
  wall.run(1.5)
  expect(wall.player.pose.position[2]).toBeGreaterThan(-5)
  const flying = runner(ground)
  flying.player.flying = true
  flying.player.rush(goal, 2)
  flying.run(.5)
  expect(flying.player.pose.position[2]).toBeCloseTo(.5, 1)
})
