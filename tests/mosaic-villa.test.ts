import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { InteractionSystem } from '../src/game/interaction'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { seedHash } from '../src/world/noise'
import villa from '../src/world/prefabs/island/definitions/field/landmarks/mosaikvilla'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { World } from '../src/world/world'

const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]
const islandSites = [['temperate', 11], ['mediterran', 2]] as const

test('the world villa varies its roof, wings and mosaic without covering the courtyard walkway', () => {
  const variants = Array.from({ length: 40 }, (_, i) => new IslandPrefab(villa, [40, 62, 30],
    seedHash(`Mosaikhof ${i}`), prefabPalette(i % 2 === 0 ? 'mediterran' : 'temperate', villa, i), () => 61, undefined, i % 4))
  const values = (key: string) => new Set(variants.map(p => p.configuration.get(key)))
  expect(values('Villenräume')).toEqual(new Set([4, 5, 6, 7, 8]))
  expect(values('Villaform').size).toBe(3)
  expect(values('Mosaikmotiv')).toEqual(new Set(['Reiher', 'Fisch', 'Sonnenrad']))
  const patterns = new Map<string | number | undefined, number[]>()
  for (const p of variants) {
    const cover = p.writtenBlock(p.world(0, 0, 0))!
    expect(cover).toBeGreaterThanOrEqual(Block.CoveredMosaic)
    expect(cover).toBeLessThan(Block.CoveredMosaic + 4)
    expect(blocks[cover].useReplacement).toBeDefined()
    expect(p.chests).toHaveLength(2)
    const colors = Array.from({ length: 9 }, (_, dz) => Array.from({ length: 9 }, (_, dx) => {
      const cell = p.world(dx - 4, 0, dz - 4)
      expect(p.writtenBlock(p.world(dx - 4, 1, dz - 4))).toBe(Block.Air)
      const id = p.writtenBlock(cell)!
      return blocks[id].useReplacement ?? id
    })).flat()
    expect(new Set(colors).size).toBeGreaterThanOrEqual(3)
    const motif = p.configuration.get('Mosaikmotiv')
    if (!patterns.has(motif)) patterns.set(motif, colors)
    expect(patterns.get(motif)).toEqual(colors)
  }
  expect(new Set([...patterns.values()].map(colors => colors.join(','))).size).toBe(3)
})

test.each(islandSites)('a player can clear a covered piece of the mosaic on a generated %s island', (biome, index) => {
  const seed = `${biome}:Mosaikhof ${index}~reich`
  const world = new World('mosaic-villa', seed, [], undefined, true, undefined, 1024, 'oval', biome)
  const p = world.terrain.prefabs.find(prefab => prefab.design === villa)!
  expect(p).toBeDefined()
  for (let cz = chunkOf(p.minZ); cz <= chunkOf(p.maxZ); cz++) for (let cx = chunkOf(p.minX); cx <= chunkOf(p.maxX); cx++) {
    world.acceptData(cx, cz, world.request(cx, cz).revision, world.terrain.generate(cx, cz))
  }
  const tile = p.world(0, 0, 0), before = world.baseAt(...tile), pigment = blocks[before].useReplacement
  expect(pigment).toBeDefined()
  const session = new Session(world.id, villa.name, seed, 'collect', undefined, new IslandSimulation(world))
  session.player.teleport({ position: center(p.world(0, 1, 2)), yaw: -p.rotation * Math.PI / 2, pitch: -.69 })
  const interaction = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {}, fireChanged: () => {} })
  interaction.step({ mine: false, place: true, force: false }, SIMULATION_STEP, tile)
  expect(world.baseAt(...tile)).toBe(pigment)
  expect(p.chests.every(({ at }) => world.chests.hasItems(at))).toBe(true)
})
