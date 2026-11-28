import { expect, test } from 'vitest'
import { NpcWalker } from '../src/game/npcs/npc-walker'
import type { NpcSurroundings } from '../src/game/npcs/npc-walker'
import type { NpcWorkspot } from '../src/game/npcs/npc-chores'
import { Block } from '../src/world/block-ids'
import type { BlockReader, Vec3 } from '../src/world/grid'

const home: Vec3 = [.5, 10, .5]
const pond = (x: number, z: number) => x >= 3 && x <= 5 && z >= -2 && z <= 2
const world: BlockReader = (x, y, z) => y === 9 && pond(x, z) ? Block.Water : y < 10 ? Block.Stone : Block.Air

function run(walker: NpcWalker, seconds: number, surroundings: Partial<NpcSurroundings> = {}, visit?: (walker: NpcWalker) => void) {
  for (let elapsed = 0; elapsed < seconds; elapsed += .1) {
    walker.step(.1, { read: world, night: false, obstacles: [], ...surroundings })
    visit?.(walker)
  }
}

const distance = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2])

test('by day an NPC wanders around its home, never into water and never beyond its radius', () => {
  const walker = new NpcWalker(home, 6, 11)
  const visited = new Set<string>()
  let walking = 0
  run(walker, 240, {}, ({ position, motion }) => {
    expect(Math.max(Math.abs(position[0] - home[0]), Math.abs(position[2] - home[2]))).toBeLessThanOrEqual(6.01)
    expect(pond(Math.floor(position[0]), Math.floor(position[2]))).toBe(false)
    expect(position[1]).toBe(10)
    visited.add(`${Math.floor(position[0])},${Math.floor(position[2])}`)
    if (motion === 'Walk') walking++
  })
  expect(visited.size).toBeGreaterThan(12)
  expect(walking).toBeGreaterThan(100)
  expect(walking).toBeLessThan(2300)
})

test('the same seed makes the same walk', () => {
  const a = new NpcWalker(home, 6, 5), b = new NpcWalker(home, 6, 5)
  run(a, 60)
  run(b, 60)
  expect(a.position).toEqual(b.position)
})

test('at night an NPC returns to its home and rests there', () => {
  const walker = new NpcWalker(home, 6, 3)
  run(walker, 40)
  run(walker, 30, { night: true })
  expect(distance(walker.position, home)).toBeLessThan(.01)
  run(walker, 30, { night: true }, ({ position, motion }) => {
    expect(distance(position, home)).toBeLessThan(.01)
    expect(motion).toBe('Idle')
  })
})

test('an NPC stops and turns to face a player who comes close', () => {
  const walker = new NpcWalker(home, 6, 7)
  run(walker, 20)
  const before = [...walker.position]
  const player: Vec3 = [walker.position[0] + 2, 10, walker.position[2] + 2]
  run(walker, 3, { attention: player }, ({ motion }) => expect(motion).toBe('Idle'))
  expect(walker.position).toEqual(before)
  const { position, yaw } = walker
  const facing = [-Math.sin(yaw), -Math.cos(yaw)]
  const toward = [player[0] - position[0], player[2] - position[2]]
  expect(facing[0] * toward[0] + facing[1] * toward[1]).toBeCloseTo(Math.hypot(...toward), 3)
})

test('an NPC waits instead of walking into a player standing on its way', () => {
  const walker = new NpcWalker(home, 6, 9)
  let blocker: Vec3 | undefined
  run(walker, 60, {}, current => {
    blocker ??= current.motion === 'Walk' ? current.nextStop : undefined
  })
  const obstacle = blocker!
  const watcher = new NpcWalker(home, 6, 9)
  run(watcher, 60, { obstacles: [obstacle] }, ({ position }) => {
    expect(distance(position, obstacle)).toBeGreaterThan(.6)
  })
})

test('an NPC whose floor disappears is brought back to its home', () => {
  const walker = new NpcWalker(home, 6, 2)
  run(walker, 30)
  const [x, , z] = walker.position.map(Math.floor)
  const holed: BlockReader = (bx, by, bz) => bx === x && bz === z && by >= 6 && by < 10 ? Block.Air : world(bx, by, bz)
  walker.step(.1, { read: holed, night: false, obstacles: [] })
  expect(walker.position).toEqual(home)
})

const anvil: NpcWorkspot = { chore: 'hammer', stand: [-3.5, 10, 2.5], face: [-3.5, 11, 4.5] }

/** Whether `walker` stands on the stand of `spot` facing its work. */
function atWork(walker: NpcWalker, spot: NpcWorkspot) {
  const facing = [-Math.sin(walker.yaw), -Math.cos(walker.yaw)]
  const toward = [spot.face[0] - walker.position[0], spot.face[2] - walker.position[2]]
  return distance(walker.position, spot.stand) < .01 && facing[0] * toward[0] + facing[1] * toward[1] > .99 * Math.hypot(...toward)
}

test('by day an NPC with a work spot spends much of its time working there, facing its work', () => {
  const walker = new NpcWalker(home, 6, 13, 0, [anvil])
  let working = 0
  run(walker, 240, {}, current => {
    if (!current.chore) return
    working++
    expect(current.chore).toBe('hammer')
    expect(current.motion).toBe('Idle')
    expect(atWork(current, anvil)).toBe(true)
  })
  expect(working).toBeGreaterThan(600)
  expect(working).toBeLessThan(2300)
})

/** Step `walker` by day until it starts working, for at most four minutes. */
function untilWorking(walker: NpcWalker) {
  for (let elapsed = 0; elapsed < 240 && !walker.chore; elapsed += .1) walker.step(.1, { read: world, night: false, obstacles: [] })
  expect(walker.chore).toBeDefined()
}

test('an NPC pauses its work for a close player and resumes it when the player leaves', () => {
  const walker = new NpcWalker(home, 6, 13, 0, [anvil])
  untilWorking(walker)
  run(walker, 2, { attention: [walker.position[0] + 2, 10, walker.position[2]] }, ({ chore }) => expect(chore).toBeUndefined())
  walker.step(.1, { read: world, night: false, obstacles: [] })
  expect(walker.chore).toBe('hammer')
  expect(atWork(walker, anvil)).toBe(true)
})

test('at night an NPC leaves its work and goes home', () => {
  const walker = new NpcWalker(home, 6, 13, 0, [anvil])
  untilWorking(walker)
  run(walker, 60, { night: true })
  expect(walker.chore).toBeUndefined()
  expect(distance(walker.position, home)).toBeLessThan(.01)
})
