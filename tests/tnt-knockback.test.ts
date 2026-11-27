import { expect, test } from 'vitest'
import { PlayerController } from '../src/game/player'
import { Block } from '../src/world/block-ids'

const still = { forward: 0, strafe: 0, jump: false, descend: false, fast: false }
const floor = (_x: number, y: number) => y < 20 ? Block.Stone : Block.Air

function standing() {
  const player = new PlayerController({ position: [.5, 20, .5], yaw: 0, pitch: 0 }, floor)
  for (let i = 0; i < 10; i++) player.step(still, 1 / 60)
  return player
}

test('a blast push throws a standing player up and away, and ground friction stops the slide', () => {
  const player = standing()
  expect(player.grounded).toBe(true)
  player.push([9, 6, 0])
  let peak = 20
  for (let i = 0; i < 30; i++) {
    player.step(still, 1 / 60)
    peak = Math.max(peak, player.pose.position[1])
  }
  expect(peak).toBeGreaterThan(20.4)
  expect(player.pose.position[0]).toBeGreaterThan(2)
  for (let i = 0; i < 180; i++) player.step(still, 1 / 60)
  const rest = player.pose.position[0]
  for (let i = 0; i < 60; i++) player.step(still, 1 / 60)
  expect(player.pose.position[0]).toBeCloseTo(rest, 3)
  expect(player.grounded).toBe(true)
})

test('a teleport cancels a running push', () => {
  const player = standing()
  player.push([9, 0, 0])
  player.teleport({ position: [.5, 20, .5], yaw: 0, pitch: 0 })
  for (let i = 0; i < 30; i++) player.step(still, 1 / 60)
  expect(player.pose.position[0]).toBeCloseTo(.5, 3)
})
