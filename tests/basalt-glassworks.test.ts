import { expect, test } from 'vitest'
import { InteractionSystem } from '../src/game/interaction'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { Session } from '../src/game/session'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { isLava } from '../src/world/lava-level'
import { seedHash } from '../src/world/noise'
import glassworks from '../src/world/prefabs/island/definitions/regional/basaltwueste/kiln'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { World } from '../src/world/world'

const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]

test('glassworks seeds vary the halls, chimney heights and glass tint around a sealed channel', () => {
  const sites = Array.from({ length: 30 }, (_, i) => new IslandPrefab(glassworks, [25, 63, -17],
    seedHash(`Glashalle ${i}`), prefabPalette('basaltwueste', glassworks, i), () => 61, undefined, i % 4))
  const values = (feature: string) => new Set(sites.map(p => p.configuration.get(feature)))
  expect(values('Werkstätten')).toEqual(new Set([3, 4, 5]))
  expect(values('Werksplan').size).toBe(3)
  expect(values('Schlothöhe')).toEqual(new Set([10, 12, 14]))
  expect(values('Sichtglas').size).toBe(2)
  for (const p of sites) {
    const gate = 4 - p.length
    expect(p.writtenBlock(p.world(0, 1, gate))).toBe(Block.GlassworksFlue)
    expect(p.writtenBlock(p.world(0, -1, gate))).toBe(Block.SlagBrick)
    expect(p.writtenBlock(p.world(0, -1, gate - 1))).toBe(Block.Lava)
    expect(p.writtenBlock(p.world(0, -1, gate + 1))).toBe(Block.Air)
    expect(p.chests).toHaveLength(2)
    expect(p.chests.flatMap(chest => chest.loot).some(({ id }) => id === Item.Glass)).toBe(true)
  }
})

test.each([0, 3])('operating the flue releases real lava into the closed inspection trough on seed %i', index => {
  const seed = `basaltwueste:Glaswerk ${index}~reich`
  const world = new World('glassworks', seed, [], undefined, true, undefined, 1024, 'oval', 'basaltwueste')
  const site = world.terrain.prefabs.find(p => p.design === glassworks)!
  expect(site).toBeDefined()
  for (let cz = chunkOf(site.minZ); cz <= chunkOf(site.maxZ); cz++) for (let cx = chunkOf(site.minX); cx <= chunkOf(site.maxX); cx++) {
    world.acceptData(cx, cz, world.request(cx, cz).revision, world.terrain.generate(cx, cz))
  }
  const gate = 4 - site.length
  const handle = site.world(0, 1, gate), valve = site.world(0, -1, gate), trough = site.world(0, -1, gate + 1)
  expect(world.read(...site.world(0, -1, gate - 1))).toBe(Block.Lava)
  const session = new Session(world.id, glassworks.name, seed, 'collect', undefined, new IslandSimulation(world))
  session.player.teleport({ position: center(site.world(2, 1, gate)), yaw: (1 - site.rotation) * Math.PI / 2, pitch: -.49 })
  const interaction = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {}, fireChanged: () => {} })
  for (let i = 0; i < 16; i++) world.lava.advance(.28)
  expect(world.read(...trough)).toBe(Block.Air)
  interaction.step({ mine: false, place: true, force: false }, SIMULATION_STEP, handle)
  expect(world.baseAt(...handle)).toBe(Block.LitGlassworksFlue)
  expect(world.baseAt(...valve)).toBe(Block.Air)
  const watch = Array.from({ length: 3 }, (_, i) => site.world(0, -1, gate + i + 1))
  const filled = new Set<number>()
  for (let i = 0; i < 32; i++) {
    world.lava.advance(.28)
    for (const [index, cell] of watch.entries()) if (isLava(world.read(...cell))) filled.add(index)
  }
  expect(filled.size).toBeGreaterThanOrEqual(2)
  expect(isLava(world.read(...site.world(2, 1, gate)))).toBe(false)
  expect(site.chests.every(({ at }) => world.chests.hasItems(at))).toBe(true)
})
