import { expect, test } from 'vitest'
import { chestInventory } from '../src/game/chest-storage'
import { Session } from '../src/game/session'
import { BlockEffects } from '../src/render/block-effects'
import { Particles } from '../src/render/particles'
import type { BlockChange } from '../src/world/block-change'
import { Block } from '../src/world/block-ids'
import { doorId, doorKinds } from '../src/world/construction'
import { AREA, SIZE, cellIndex } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import { flowingWater, waterStrength } from '../src/world/water-level'
import { World } from '../src/world/world'

function loadWorld() {
  const world = new World('changes', 'Kiesel')
  const column = world.request(0, 0)
  world.acceptData(0, 0, column.revision, new Uint16Array(AREA * SIZE), null)
  return world
}

function fillChest(world: World, chest: Vec3) {
  expect(world.set(...chest, Block.Chest)).toBe(true)
  const inventory = chestInventory()
  inventory.add(Block.Stone, 12)
  expect(world.chests.write(chest, inventory)).toBe(true)
}

test('regular edits protect a filled chest and reject placement into trapped water', () => {
  const world = loadWorld()
  const chest: Vec3 = [8, 4, 8]
  fillChest(world, chest)
  expect(world.set(...chest, Block.Air)).toBe(false)
  expect(world.baseAt(...chest)).toBe(Block.Chest)
  expect(world.chests.read(chest).count(Block.Stone)).toBe(12)

  const wet: Vec3 = [4, 4, 4]
  const escape: Vec3 = [4, 5, 4]
  const sides: Vec3[] = [[3, 4, 4], [5, 4, 4], [4, 4, 3], [4, 4, 5], [4, 3, 4], escape]
  for (const side of sides) world.set(...side, Block.Stone)
  world.writeFlow(...wet, flowingWater(23))

  expect(world.set(...wet, Block.Boards)).toBe(false)
  expect(waterStrength(world.voxelAt(...wet))).toBe(23)
  world.set(...escape, Block.Air)
  expect(world.set(...wet, Block.Boards)).toBe(true)
  expect(world.baseAt(...wet)).toBe(Block.Boards)
  expect(waterStrength(world.voxelAt(...escape))).toBe(23)
})

test('a falling door reports both movements in source order', () => {
  const world = loadWorld()
  const landing: Vec3 = [8, 3, 8], lower: Vec3 = [8, 4, 8], upper: Vec3 = [8, 5, 8]
  const door = doorId(doorKinds[0], 1, true)
  const top = doorId(doorKinds[0], 1, true, true)
  world.set(...lower, door)
  world.set(...upper, top)
  const movements: Array<[Vec3, Vec3]> = []
  const observed: number[][] = []
  world.onBlockChange = () => observed.push([landing, lower, upper].map(cell => world.baseAt(...cell)))

  expect(world.dropBlock(lower, landing, (from, to) => movements.push([from, to]))).toBe(true)
  expect(movements).toEqual([[lower, landing], [upper, lower]])
  expect([landing, lower, upper].map(cell => world.baseAt(...cell))).toEqual([door, top, Block.Air])
  expect(observed).toEqual(Array(3).fill([door, top, Block.Air]))
})

test('observers of a falling chest see the landed chest, its contents and displaced water', () => {
  const world = loadWorld()
  const from: Vec3 = [8, 4, 8], to: Vec3 = [8, 3, 8]
  fillChest(world, from)
  world.writeFlow(...to, flowingWater(23))
  const events: BlockChange[] = []
  const observed: unknown[] = []
  world.onBlockChange = change => {
    events.push(change)
    observed.push({
      blocks: [world.baseAt(...from), world.baseAt(...to)],
      chests: world.chests.snapshot().map(([index]) => index),
      water: [waterStrength(world.voxelAt(...from)), waterStrength(world.voxelAt(...to))],
    })
  }

  expect(world.dropBlock(from, to)).toBe(true)
  const landed = { blocks: [Block.Air, Block.Chest], chests: [cellIndex(...to)], water: [23, 0] }
  expect(observed).toEqual([landed, landed])
  expect(events).toEqual([
    { kind: 'gravity', cell: from, block: Block.Air },
    { kind: 'gravity', cell: to, block: Block.Chest },
  ])
  expect(world.chests.read(to).count(Block.Stone)).toBe(12)
})

test('a light moved by gravity updates the saved edit and invalidates both sides of a chunk seam', () => {
  const world = loadWorld()
  const neighbor = world.request(1, 0)
  world.acceptData(1, 0, neighbor.revision, new Uint16Array(AREA * SIZE), null)
  const source = world.request(0, 0)
  const from: Vec3 = [15, 4, 8], to: Vec3 = [15, 3, 8]
  const changes: BlockChange[] = []
  world.onBlockChange = change => changes.push(change)

  expect(world.set(...from, Block.Glow)).toBe(true)
  expect(changes).toEqual([{ kind: 'edit', cell: from, block: Block.Glow }])
  const sourceRevision = source.revision
  const neighborRevision = neighbor.revision
  const lightRevision = world.lightRevision

  expect(world.dropBlock(from, to)).toBe(true)
  expect([...world.blockEdits()]).toEqual([[cellIndex(...to), Block.Glow]])
  expect([...world.loadedLightBlocks()].map(light => light.cell).filter(([, y]) => y >= 0)).toEqual([to])
  expect(world.lightRevision).toBeGreaterThan(lightRevision)
  expect(source.revision).toBeGreaterThan(sourceRevision)
  expect(neighbor.revision).toBeGreaterThan(neighborRevision)
})

test('remote effects play edits normally and animate lateral gravity without edit sounds', () => {
  const session = new Session('effects', 'Test', 'Kiesel', 'free')
  const cell: Vec3 = [8, 4, 8], from: Vec3 = [7, 5, 8]
  session.player.teleport({ position: [8.5, 4, 8.5], yaw: 0, pitch: 0 })
  const particles = new Particles()
  const sounds: string[] = []
  const effects = new BlockEffects({ particles }, { play: sound => sounds.push(sound), chip() {}, resonate: () => {} })
  const changes: BlockChange[] = [
    { kind: 'growth', cell, block: Block.Log },
    { kind: 'pickup', cell, block: Block.Air },
    { kind: 'gravity', cell, block: Block.Log },
  ]
  for (const change of changes) effects.remote(session, change, Block.Leaves, null, true)
  expect(sounds).toEqual([])
  expect(particles.object.count).toBe(0)

  const drift: BlockChange = { kind: 'gravity', cell, block: Block.Leaves, driftFrom: from }
  effects.remote(session, drift, Block.Air, null, false)
  expect(particles.object.count).toBe(0)
  effects.remote(session, drift, Block.Air, null, true)
  const driftParticles = particles.object.count
  expect(driftParticles).toBeGreaterThan(0)
  expect(sounds).toEqual([])

  effects.remote(session, { kind: 'edit', cell, block: Block.Boards }, Block.Air, null, true)
  const placementParticles = particles.object.count
  expect(placementParticles).toBeGreaterThan(driftParticles)
  effects.remote(session, { kind: 'edit', cell, block: Block.Air }, Block.Boards, null, true)
  expect(particles.object.count).toBeGreaterThan(placementParticles)
  expect(sounds).toEqual(['place', 'mine'])
})

test('remote tuning plays the new pitch once without treating the bowl as a placement', () => {
  const session = new Session('resonance', 'Test', 'Kiesel', 'free')
  const cell: Vec3 = [8, 4, 8]
  session.player.teleport({ position: [8.5, 4, 9.5], yaw: 0, pitch: 0 })
  const particles = new Particles(), sounds: string[] = [], tones: number[] = []
  const effects = new BlockEffects({ particles }, { play: sound => sounds.push(sound), chip() {}, resonate: tone => tones.push(tone) })
  const tuned: BlockChange = { kind: 'edit', cell, block: Block.ResonanceBowl + 1 }
  effects.remote(session, tuned, Block.ResonanceBowl, null, false)
  effects.remote(session, tuned, Block.ResonanceBowl, null, true)
  expect(tones).toEqual([196])
  expect(sounds).toEqual([])
  expect(particles.object.count).toBe(0)

  effects.remote(session, tuned, Block.Air, null, true)
  expect(tones).toEqual([196])
  expect(sounds).toEqual(['place'])
})
