import { expect, test } from 'vitest'
import { caveLoop, caveLoops, LOOP_RATE } from '../src/game/sound/cave/cave-loops'
import { caveLoopMix, caveRates } from '../src/game/sound/cave/cave-mix'
import { caveEcho } from '../src/game/sound/cave/cave-reverb'
import { CaveSense, type CaveSpace } from '../src/game/sound/cave/cave-sense'
import { caveVoice, caveVoices } from '../src/game/sound/cave/cave-voices'
import { Block } from '../src/world/block-ids'
import { ConnectedCaves } from '../src/world/caves/connected-caves'
import type { BlockReader, Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { terrainReader } from './helpers/terrain-reader'

const quiet: CaveSpace = { water: 0, fall: 0, lava: 0, crystal: 0, ice: 0, depth: .3, size: .5, mountain: false }

/** Listen for two seconds in one place. */
function listen(read: BlockReader, eye: Vec3, sense = new CaveSense()) {
  let space: CaveSpace | undefined
  for (let i = 0; i < 17; i++) space = sense.survey(read, eye, 60, .12)
  return space
}
const room = (half: number, wall: (x: number, y: number, z: number) => number = () => Block.Stone): BlockReader =>
  (x, y, z) => Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) < half ? Block.Air : wall(x, y, z)

test('a crawlway sounds small and a hall large', () => {
  expect(listen(room(2), [.5, .5, .5])!.size).toBeLessThan(.1)
  expect(listen(room(16), [.5, .5, .5])!.size).toBeGreaterThan(.9)
})

test('water, lava and crystals are heard from where they are and fade after leaving them', () => {
  const lake = room(9, (_, y) => y < 0 ? Block.Lava : Block.Stone)
  const sense = new CaveSense()
  expect(listen(lake, [.5, .5, .5], sense)!.lava).toBeGreaterThan(.4)
  expect(listen(room(9), [.5, .5, .5], sense)!.lava).toBeLessThan(.4)
  expect(listen(room(6, x => x > 0 ? Block.Amethyst : Block.Stone), [.5, .5, .5])!.crystal).toBeGreaterThan(.5)
})

test('the metro is no cave', () => {
  expect(listen(room(5, (_, y) => y < 0 ? Block.MetroRailX : Block.GraniteAshlar), [.5, .5, .5])).toBeUndefined()
})

test('the fall of a mountain hall is found by listening', () => {
  const terrain = new Terrain('kristallhochland:a', undefined, 768, 'oval', 'kristallhochland')
  const [hall] = new ConnectedCaves(terrain, terrain.geology.seed).mountainHalls(0, 0)
  const space = listen(terrainReader(terrain), hall.center)!
  expect(space).toMatchObject({ mountain: true, lava: 0 })
  expect(space.fall).toBeGreaterThan(.3)
  expect(space.size).toBeGreaterThan(.5)
})

test('drops, bubbles, cracks and bats belong to the places that make them', () => {
  const dry = caveRates(quiet), wet = caveRates({ ...quiet, water: .8 }), molten = caveRates({ ...quiet, lava: 1 })
  expect(wet.drip).toBeGreaterThan(dry.drip * 2)
  expect(molten.drip).toBe(0)
  expect(molten.bubble).toBeGreaterThan(dry.bubble)
  expect(caveRates({ ...quiet, ice: .9 }).crack).toBeGreaterThan(dry.crack)
  expect(caveRates({ ...quiet, depth: .05 }).rumble).toBe(0)
  expect(caveRates({ ...quiet, size: 0 }).bats).toBe(0)
  expect(caveLoopMix({ ...quiet, fall: 1 }).cascade.level).toBeGreaterThan(caveLoopMix(quiet).cascade.level)
})

test('loops run on without a jump at their seam', () => {
  for (const kind of caveLoops) {
    const data = caveLoop(kind)
    let steepest = 0
    for (let i = 1; i < data.length; i++) steepest = Math.max(steepest, Math.abs(data[i] - data[i - 1]))
    expect(Math.abs(data[0] - data[data.length - 1])).toBeLessThanOrEqual(steepest)
    expect(data.length).toBeGreaterThan(LOOP_RATE * 5)
    expect(data.every(Number.isFinite)).toBe(true)
  }
})

test('every voice is finite, ends in silence and differs between takes', () => {
  for (const kind of caveVoices) {
    const take = caveVoice(kind, 24_000, 0)
    expect(take.every(value => Math.abs(value) <= 1)).toBe(true)
    expect(Math.abs(take[take.length - 1])).toBeLessThan(.001)
    expect(caveVoice(kind, 24_000, 1)).not.toEqual(take)
  }
})

test('echoes die away and differ between both ears', () => {
  const [left, right] = caveEcho(24_000, 3, 5)
  const energy = (from: number, to: number) => left.slice(from, to).reduce((sum, value) => sum + value * value, 0)
  expect(energy(0, 24_000)).toBeGreaterThan(energy(24_000, 48_000) * 10)
  expect(right).not.toEqual(left)
})
