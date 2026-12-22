import { expect, test } from 'vitest'
import { bodyClear, PlayerController } from '../src/game/player'
import type { Movement } from '../src/game/player'
import { architecturePlacement } from '../src/world/architecture-blocks'
import { Block } from '../src/world/blocks'
import { UNKNOWN } from '../src/world/grid'
import type { BlockReader } from '../src/world/grid'

const neutral: Movement = { forward: 0, strafe: 0, jump: false, descend: false, fast: false }
const floor: BlockReader = (_x, y) => y < 1 ? Block.Stone : Block.Air
const playerAt = (read = floor) => new PlayerController({ position: [.5, 1, .5], yaw: 0, pitch: 0 }, read)
const step = (player: PlayerController, input: Partial<Movement> = {}, ticks = 1) => {
  for (let index = 0; index < ticks; index++) player.step({ ...neutral, ...input }, 1 / 60)
}

test('W dives, S raises the glider, and A/D steer left and right', () => {
  const airborne = () => new PlayerController({ position: [.5, 64, .5], yaw: 0, pitch: 0 }, floor)
  const flare = airborne(), dive = airborne(), left = airborne(), right = airborne()
  for (const player of [flare, dive, left, right]) expect(player.toggleGlider()).toBe('opened')
  step(dive, { forward: 1 }, 120)
  step(flare, { forward: -1 }, 120)
  step(left, { strafe: -1 }, 55)
  step(right, { strafe: 1 }, 55)
  expect(flare.glidePose?.pitch).toBeGreaterThan(0)
  expect(dive.glidePose?.pitch).toBeLessThan(0)
  expect(dive.glideSpeed).toBeGreaterThan(flare.glideSpeed)
  expect(dive.pose.position[2]).toBeLessThan(flare.pose.position[2])
  expect(dive.pose.position[1]).toBeLessThan(flare.pose.position[1])
  expect(flare.pose.position[1]).toBeLessThan(64)
  expect(left.pose.position[0]).toBeLessThan(.5)
  expect(right.pose.position[0]).toBeGreaterThan(.5)
  expect(left.glidePose?.bank).toBeLessThan(0)
  expect(right.glidePose?.bank).toBeGreaterThan(0)
  expect(right.travel).toEqual({ walk: 0, climb: 0, swim: 0 })
})

test('the glider needs clearance, replaces creative flight and folds on landing or contact with a wall', () => {
  expect(playerAt().toggleGlider()).toBe('unavailable')
  const water = new PlayerController({ position: [.5, 8.5, .5], yaw: 0, pitch: 0 }, () => Block.Water)
  expect(water.toggleGlider()).toBe('unavailable')
  const landing = new PlayerController({ position: [.5, 3, .5], yaw: 0, pitch: 0 }, floor)
  landing.flying = true
  expect(landing.toggleGlider()).toBe('opened')
  expect(landing.flying).toBe(false)
  step(landing, {}, 90)
  expect(landing.grounded).toBe(true)
  expect(landing.gliding).toBe(false)
  expect(landing.pose.position[1]).toBeCloseTo(1, 3)
  const wall: BlockReader = (_x, y, z) => z < -1 ? Block.Stone : floor(0, y, z)
  const player = new PlayerController({ position: [.5, 15, .5], yaw: 0, pitch: 0 }, wall)
  expect(player.toggleGlider()).toBe('opened')
  step(player, {}, 15)
  expect(player.gliding).toBe(false)
  expect(bodyClear(player.pose.position, wall)).toBe(true)
  expect(player.toggleGlider()).toBe('opened')
  expect(player.toggleGlider()).toBe('closed')
  expect(player.toggleGlider()).toBe('opened')
  player.teleport({ ...player.pose, position: [5, 15, 5] })
  expect(player.gliding).toBe(false)
})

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

test('a normal jump peaks just above a single block', () => {
  const player = playerAt()
  step(player)
  step(player, { jump: true })
  let peak = player.pose.position[1]
  for (let i = 0; i < 40; i++) {
    step(player)
    peak = Math.max(peak, player.pose.position[1])
  }
  expect(peak - 1).toBeGreaterThan(1)
  expect(peak - 1).toBeLessThan(1.08)
})

test('Space toward a nearby two-block ledge climbs it with a swept path', () => {
  const ledge: BlockReader = (_x, y, z) => y < 1 || (z < 0 && y < 3) ? Block.Stone : Block.Air
  const player = playerAt(ledge)
  step(player, { forward: 1 }, 16)
  expect(player.pose.position[1]).toBeCloseTo(1, 3)
  step(player, { forward: 1, jump: true })
  expect(player.pose.position[1]).toBeLessThan(1.4)
  let climbed = player.travel.climb
  for (let i = 0; i < 44; i++) {
    step(player, { forward: 1 })
    climbed += player.travel.climb
    expect(bodyClear(player.pose.position, ledge)).toBe(true)
  }
  expect(player.pose.position[1]).toBeCloseTo(3, 3)
  expect(player.pose.position[2]).toBeLessThan(-.3)
  expect(climbed).toBeCloseTo(2, 1)
})

test('a running jump can grab the same ledge while still rising', () => {
  const ledge: BlockReader = (_x, y, z) => y < 1 || (z < 0 && y < 3) ? Block.Stone : Block.Air
  const player = new PlayerController({ position: [.5, 1, 1.3], yaw: 0, pitch: 0 }, ledge)
  step(player)
  step(player, { forward: 1, jump: true }, 16)
  step(player, { forward: 1 }, 40)
  expect(player.pose.position[1]).toBeCloseTo(3, 3)
  expect(player.pose.position[2]).toBeLessThan(-.3)
})

test('higher walls, low ceilings and unloaded ledges cannot be climbed', () => {
  const worlds: BlockReader[] = [
    (_x, y, z) => y < 1 || (z < 0 && y < 4) ? Block.Stone : Block.Air,
    (_x, y, z) => y < 1 || (z < 0 && y < 3) || y === 4 ? Block.Stone : Block.Air,
    (_x, y, z) => z < 0 ? UNKNOWN : y < 1 ? Block.Stone : Block.Air,
  ]
  for (const read of worlds) {
    const player = playerAt(read)
    step(player, { forward: 1 }, 16)
    step(player, { forward: 1, jump: true }, 70)
    expect(player.pose.position[2]).toBeGreaterThan(.29)
    expect(player.pose.position[1]).toBeLessThan(2.09)
  }
})

test('new obstructions abort a climb before the player enters them', () => {
  let overhang = false
  const cliff: BlockReader = (_x, y, z) => y < 1 || (z < 0 && y < 3) ||
    (overhang && z >= 0 && y === 4) ? Block.Stone : Block.Air
  const player = playerAt(cliff)
  step(player, { forward: 1 }, 16)
  step(player, { forward: 1, jump: true }, 4)
  overhang = true
  step(player, { forward: 1 }, 45)
  expect(bodyClear(player.pose.position, cliff)).toBe(true)
  expect(player.pose.position[2]).toBeGreaterThan(.29)
  expect(player.pose.position[1]).toBeCloseTo(1, 3)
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

test.each([false, true])('stairs keep ground contact and ease the view on descent=%s', down => {
  const stair = architecturePlacement(Block.StoneStairs, 2)
  const read: BlockReader = (_x, y, z) => {
    const rise = Math.min(4, Math.max(0, -z))
    if (y < rise || y < 1 || (z < -4 && y === 4)) return Block.Stone
    return z < 0 && z >= -4 && y === rise ? stair : Block.Air
  }
  const player = new PlayerController({
    position: down ? [.5, 5, -5.4] : [.5, 1, .7], yaw: down ? Math.PI : 0, pitch: 0,
  }, read)
  step(player)
  let rise = 0
  for (let tick = 0; tick < 92; tick++) {
    const before = player.pose.position[1]
    const eye = player.renderPose(1).eye[1]
    step(player, { forward: 1 })
    rise = Math.max(rise, Math.abs(player.pose.position[1] - before))
    expect(player.grounded).toBe(true)
    expect(bodyClear(player.pose.position, read)).toBe(true)
    const first = player.renderPose(0).eye[1], last = player.renderPose(1).eye[1]
    expect(first).toBeCloseTo(eye, 5)
    expect(player.renderPose(.5).eye[1]).toBeCloseTo((first + last) / 2, 5)
    expect(Math.abs(last - first)).toBeLessThan(.22)
  }
  expect(rise).toBeGreaterThan(.49)
  expect(player.pose.position[1]).toBeCloseTo(down ? 1 : 5, 2)
})

test('walking eases into motion and neither pause nor teleport carries momentum into a new pose', () => {
  const player = playerAt()
  const first = player.step({ ...neutral, forward: 1 }, 1 / 60)
  step(player, { forward: 1 }, 16)
  const regular = player.step({ ...neutral, forward: 1 }, 1 / 60)
  expect(first).toBeGreaterThan(0)
  expect(first).toBeLessThan(regular * .5)
  expect(regular).toBeCloseTo(4.7 / 60, 3)
  const coast = player.step(neutral, 1 / 60)
  expect(coast).toBeGreaterThan(0)
  expect(coast).toBeLessThan(regular)
  player.stopHorizontal()
  expect(player.step(neutral, 1 / 60)).toBe(0)
  player.teleport({ position: [10, 8, -5], yaw: 0, pitch: 0 })
  expect(player.renderPose(0).position).toEqual([10, 8, -5])
})

test('the jump camera eases off both contacts while the collider jumps and lands at full height', () => {
  const player = playerAt()
  step(player)
  const standingEye = player.eye[1]
  step(player, { jump: true })
  expect(player.renderPose(1).eye[1] - standingEye).toBeLessThan((player.eye[1] - standingEye) * .6)
  for (let i = 0; i < 60 && !player.grounded; i++) {
    const priorEye = player.renderPose(1).eye[1]
    step(player)
    expect(player.renderPose(0).eye[1]).toBeCloseTo(priorEye, 5)
  }
  expect(player.grounded).toBe(true)
  expect(player.pose.position[1]).toBeCloseTo(1, 3)
  expect(player.renderPose(1).eye[1] - player.eye[1]).toBeGreaterThan(.03)
  step(player, {}, 24)
  expect(player.renderPose(1).eye[1]).toBeCloseTo(player.eye[1], 3)
})

const ledge: BlockReader = (_x, y, z) => y < 1 && z >= 0 ? Block.Stone : Block.Air

test('a jump still counts just after running off an edge, but only once', () => {
  const runner = () => {
    const player = new PlayerController({ position: [.5, 1, .2], yaw: 0, pitch: 0 }, ledge)
    step(player)
    while (player.grounded) step(player, { forward: 1 })
    return player
  }
  const late = runner()
  step(late, { forward: 1 }, 3)
  step(late, { forward: 1, jump: true })
  expect(late.takeoff).toBe(true)
  step(late, { forward: 1 }, 4)
  const height = late.pose.position[1]
  step(late, { forward: 1, jump: true })
  expect(late.takeoff).toBe(false)
  expect(height).toBeGreaterThan(1)

  const tooLate = runner()
  step(tooLate, { forward: 1 }, 12)
  step(tooLate, { forward: 1, jump: true })
  expect(tooLate.takeoff).toBe(false)
})

test('a tap shortly before landing jumps from the ground, an early one is forgotten', () => {
  const falling = (ticksBefore: number) => {
    const player = new PlayerController({ position: [.5, 3, .5], yaw: 0, pitch: 0 }, floor)
    const fall = new PlayerController({ position: [.5, 3, .5], yaw: 0, pitch: 0 }, floor)
    let ticks = 0
    while (!fall.grounded) { step(fall); ticks++ }
    expect(fall.landing).toBeGreaterThan(6)
    step(player, {}, ticks - ticksBefore)
    step(player, { jump: true })
    let jumped = false
    for (let index = 0; index < ticksBefore + 5; index++) {
      step(player)
      jumped ||= player.takeoff
    }
    return jumped
  }
  expect(falling(4)).toBe(true)
  expect(falling(20)).toBe(false)
})

test('air rushes past only without support', () => {
  const player = playerAt()
  step(player, { forward: 1 }, 20)
  expect(player.airspeed).toBe(0)
  const falling = new PlayerController({ position: [.5, 40, .5], yaw: 0, pitch: 0 }, floor)
  step(falling, {}, 40)
  expect(falling.airspeed).toBeGreaterThan(10)
  falling.teleport({ ...falling.pose })
  expect(falling.airspeed).toBe(0)
})
