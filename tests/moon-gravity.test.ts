import { Vector3 } from 'three'
import { expect, test } from 'vitest'
import { defaultAppearance, encodeAppearance } from '../src/characters/appearance'
import { Fires } from '../src/game/fire'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayerController, type Movement } from '../src/game/player'
import { Session } from '../src/game/session'
import { Avatars } from '../src/render/avatars'
import { Block } from '../src/world/block-ids'
import { AREA, HEIGHT, type BlockReader } from '../src/world/grid'
import { LUNAR_GRAVITY } from '../src/world/moon/gravity'
import { World } from '../src/world/world'

const still: Movement = { forward: 0, strafe: 0, jump: false, descend: false, fast: false }
const FLOOR = 20
const plain: BlockReader = (_x, y) => y < FLOOR ? Block.Stone : Block.Air
/** A world whose column 8/8 is cleared down to its base. */
function openWorld(biome: 'temperate' | 'kratermeer') {
  const world = new World('gravity', 'Antares', [], undefined, true, undefined, 512, 'oval', biome)
  world.acceptData(8, 8, world.request(8, 8).revision, new Uint16Array(AREA * HEIGHT).fill(Block.Base, 0, AREA))
  return world
}

/** Stand a player on the plain, or let it fall from `height` blocks above it. */
function playerOn(gravity: number, height = 0, read = plain) {
  const player = new PlayerController({ position: [.5, FLOOR + height, .5], yaw: 0, pitch: 0 }, read, undefined, gravity)
  if (!height) player.step(still, SIMULATION_STEP)
  return player
}

/** Step until the player stands on the ground; return the greatest height, the distance and the seconds it took. */
function land(player: PlayerController, input: Partial<Movement> = {}) {
  const [, , start] = player.pose.position
  let peak = 0, ticks = 0
  do {
    player.step({ ...still, ...input, jump: input.jump === true && !ticks }, SIMULATION_STEP)
    peak = Math.max(peak, player.pose.position[1] - FLOOR)
    ticks++
  } while (!player.grounded && ticks < 1200)
  return { peak, seconds: ticks * SIMULATION_STEP, distance: Math.abs(player.pose.position[2] - start) }
}

test('every moon pulls with the same weaker gravity and passes it on to its visitors', () => {
  expect(openWorld('temperate').terrain.gravity).toBe(1)
  const place = openWorld('kratermeer')
  expect(place.terrain.gravity).toBe(LUNAR_GRAVITY)
  const { player } = new Session('moon', 'Mond', 'Antares', 'free', undefined, { world: place, fire: new Fires(place) })
  player.teleport({ position: [136.5, 100, 136.5], yaw: 0, pitch: 0 })
  for (let tick = 0; tick < 60; tick++) player.step(still, SIMULATION_STEP)
  const fall = 23 * LUNAR_GRAVITY / 2
  expect(100 - player.pose.position[1]).toBeGreaterThan(fall * .95)
  expect(100 - player.pose.position[1]).toBeLessThan(fall * 1.05)
})

test('the glider opens above an island but stays packed on a moon without air', () => {
  const results = (['temperate', 'kratermeer'] as const).map(biome => {
    const place = openWorld(biome)
    const { player } = new Session('glider', 'Gleitschirm', 'Antares', 'free', undefined, { world: place, fire: new Fires(place) })
    player.teleport({ position: [136.5, 100, 136.5], yaw: 0, pitch: 0 })
    return [player.toggleGlider(), player.gliding]
  })
  expect(results).toEqual([['opened', true], ['airless', false]])
})

test('a jump on a moon rises more than three blocks, floats about two seconds and carries farther', () => {
  const home = land(playerOn(1), { jump: true, forward: 1, fast: true })
  const moon = land(playerOn(LUNAR_GRAVITY), { jump: true, forward: 1, fast: true })
  expect(home.peak).toBeGreaterThan(1)
  expect(home.peak).toBeLessThan(1.2)
  expect(moon.peak).toBeGreaterThan(3.5)
  expect(moon.peak).toBeLessThan(4)
  expect(moon.seconds).toBeGreaterThan(1.9)
  expect(moon.seconds).toBeLessThan(2.3)
  expect(moon.distance).toBeGreaterThan(home.distance * 2.5)
})

test('a fall takes longer on a moon and still ends on the ground', () => {
  const home = playerOn(1, 12), moon = playerOn(LUNAR_GRAVITY, 12)
  expect(land(moon).seconds).toBeGreaterThan(land(home).seconds * 1.6)
  expect(moon.pose.position[1]).toBeCloseTo(FLOOR, 3)
})

test('a jump on a moon lands on a wall of three blocks that stops a jump at home', () => {
  const wall: BlockReader = (x, y, z) => z < -2 && y < FLOOR + 3 ? Block.Stone : plain(x, y, z)
  const heights = [1, LUNAR_GRAVITY].map(gravity => {
    const player = playerOn(gravity, 0, wall)
    land(player, { jump: true, forward: 1 })
    return Math.round(player.pose.position[1] - FLOOR)
  })
  expect(heights).toEqual([0, 3])
})

test('loose blocks sink more slowly on a moon', () => {
  const fallen = (['temperate', 'kratermeer'] as const).map(biome => {
    const place = openWorld(biome)
    expect(place.set(136, 100, 136, Block.Sand)).toBe(true)
    for (let tick = 0; tick < 60; tick++) place.gravity.advance(SIMULATION_STEP)
    return 100 - Array.from({ length: 100 }, (_, y) => y + 1).find(y => place.read(136, y, 136) === Block.Sand)!
  })
  expect(fallen[0]).toBe(10)
  expect(fallen[1]).toBe(5)
})

test('a figure keeps its legs tucked for as long as a jump lasts on a moon', () => {
  const bend = (gravity: number) => {
    const avatars = new Avatars()
    avatars.gravity = gravity
    avatars.setLocal({ avatar: encodeAppearance(defaultAppearance()), pose: { position: [0, 0, 0], yaw: 0, pitch: 0 }, motion: 'Jump', strike: 0 })
    avatars.update(1.2, new Vector3())
    return Math.abs(avatars.object.getObjectByName('Bein_left')!.quaternion.x)
  }
  expect(bend(1)).toBeLessThan(.02)
  expect(bend(LUNAR_GRAVITY)).toBeGreaterThan(.1)
})
