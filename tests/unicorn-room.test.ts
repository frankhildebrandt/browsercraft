import { expect, test } from 'vitest'
import { Room } from '../server/room'
import type { UnicornSample } from '../src/game/unicorn-snapshots'
import type { ServerMessage } from '../src/multiplayer/protocol'
import { Block } from '../src/world/block-ids'
import { cellIndex, GENERATOR_VERSION, type Vec3 } from '../src/world/grid'

function visit(room: Room, player: string, position: Vec3) {
  room.input(player, { type: 'input', pose: { position, yaw: 0, pitch: 0 }, item: Block.Stone,
    motion: 'Idle', mine: false, place: false, force: false, target: null })
}

function observe() {
  const frames: { time: number; animals: UnicornSample[] }[] = []
  const receive = (message: ServerMessage) => {
    if (message.type === 'state') frames.push({ time: message.weatherTime, animals: structuredClone(message.unicorns ?? []) })
  }
  return { frames, receive }
}

test('a late arrival sees the same summit unicorn turn, approach a visitor and return to roaming', () => {
  const room = new Room({ code: 'A234567', mode: 'free', seed: 'tafelkrone:Einhornweide~wild', biome: 'tafelkrone',
    shape: 'oval', width: 256, generator: GENERATOR_VERSION, time: 78, weatherTime: 26, deltas: [], fires: [] })
  const home = cellIndex(26, 122, -27)
  const atPasture = (animals: UnicornSample[]) => animals.find(animal => animal[0] === home)
  const visitor: Vec3 = [24.5, 122, -29.5]
  const distance = (sample: UnicornSample) => Math.hypot(visitor[0] - sample[2], visitor[2] - sample[4])
  const tick = (count: number) => { for (let i = 0; i < count; i++) room.tick(.05) }
  const first = observe(), second = observe()
  room.join('first', { avatar: 'runa', name: 'Runa' }, first.receive)
  visit(room, 'first', visitor)
  tick(8)
  const initial = atPasture(first.frames[0].animals)!
  expect(initial?.[1]).toBe('summit')
  const beforeJoin = first.frames.length

  // The second visitor can see the pasture from farther along the same plateau.
  room.join('second', { avatar: 'runa', name: 'Tara' }, second.receive)
  visit(room, 'second', [44.5, 122, -28.5])
  tick(80)
  const samples = second.frames.map(frame => atPasture(frame.animals))
  const watching = samples[0]!
  expect(watching?.[1]).toBe('summit')
  const gaze = watching[5] + watching[10]
  const towardVisitor = (angle: number) => (-Math.sin(angle) * (visitor[0] - watching[2]) -
    Math.cos(angle) * (visitor[2] - watching[4])) / distance(watching)
  expect(towardVisitor(gaze)).toBeGreaterThan(towardVisitor(watching[5]))
  expect(samples.some(sample => sample && sample[6] > .5)).toBe(true)
  const stopped = samples.at(-1)!
  expect(distance(stopped)).toBeLessThan(distance(initial) - 1)
  expect(stopped[6]).toBeLessThan(.1)

  // Both can still see the plateau from outside the room's 32 m wildlife search.
  visit(room, 'first', [68.5, 124, -26.5])
  visit(room, 'second', [68.5, 124, -28.5])
  tick(1)
  expect(atPasture(second.frames.at(-1)!.animals)).toBeDefined()
  tick(160)
  expect(atPasture(second.frames.at(-1)!.animals)).toBeUndefined()
  expect(second.frames).toEqual(first.frames.slice(beforeJoin))
})
