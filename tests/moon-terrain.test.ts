import { expect, test } from 'vitest'
import { IslandSimulation } from '../src/game/island-simulation'
import { World } from '../src/world/world'
import { MobCamps } from '../src/game/combat/mob-camps'
import { npcSettlements } from '../src/game/npcs/npc-sites'
import { Block } from '../src/world/block-ids'
import { validIslandBiome } from '../src/world/biomes'
import { AREA, GENERATOR_VERSION, SIZE } from '../src/world/grid'
import { surveyIsland } from '../src/world/island-survey'
import { moonBiomes, type MoonBiome } from '../src/world/moon/biomes'
import { moonPrefabs } from '../src/world/moon/prefabs/catalog'
import { Terrain } from '../src/world/terrain'

const biomes = Object.keys(moonBiomes) as MoonBiome[]
const moon = (biome: MoonBiome, seed = 'Antares') => new Terrain(seed, GENERATOR_VERSION, 512, 'oval', biome)

test('a lunar name in an island seed never turns the island or its rocket pier into a moon', () => {
  for (const biome of biomes) {
    expect(validIslandBiome(biome)).toBe(false)
    const island = new Terrain(biome + ':Antares~rakete', GENERATOR_VERSION, 512, 'oval')
    expect(validIslandBiome(island.worldBiome)).toBe(true)
    expect(island.moon).toBeUndefined()
    expect(island.dock.station?.lunar).toBe(false)
    expect(island.dock.atLanding(island.dock.position)).toBe(true)
  }
})

test('even a seed forcing a liner and dense island sites leaves only lunar finds and the station on a moon', () => {
  for (const biome of biomes) {
    const terrain = moon(biome, 'vulkan:Antares~reich~liner~rakete')
    expect(terrain.dock.station).toMatchObject({ lunar: true, x: 0, z: 0 })
    expect(terrain.dock.atLanding(terrain.dock.position)).toBe(false)
    const lunar = new Set(moonPrefabs[biome].map(({ design }) => design.id))
    expect([...terrain.nearbyPrefabs(0, 0, 512)].filter(site => !lunar.has(site.design.id))).toEqual([])
    const survey = surveyIsland(terrain)
    expect(survey.landmarks.filter(site => !lunar.has(site.design.id))).toEqual([])
    expect(survey).toMatchObject({ entrances: [], signs: [], cableways: [] })
  }
})

test('each of the five moon landscapes has its own dry relief and the same surface in a chunk and on the map', () => {
  const profiles = new Set<string>()
  const surfaces = new Set<string>()
  expect(biomes).toHaveLength(5)
  for (const biome of biomes) {
    const terrain = moon(biome)
    expect(terrain.worldBiome).toBe(biome)
    const heights: number[] = []
    const materials = new Set<number>()
    for (const [cx, cz] of [[-5, -2], [2, 4], [6, -7], [0, 0]]) {
      const column = terrain.generate(cx, cz)
      if (!terrain.nearbyPrefabs(cx * SIZE + 8, cz * SIZE + 8, 8).size) expect(column.includes(Block.Water)).toBe(false)
      for (let i = 0; i < AREA; i += 5) {
        const x = cx * SIZE + i % SIZE, z = cz * SIZE + Math.floor(i / SIZE)
        const [height, block] = terrain.sampleSurface(x, z)
        if (terrain.prefabs.some(site => x >= site.minX && x <= site.maxX && z >= site.minZ && z <= site.maxZ)) continue
        expect(column[height * AREA + i]).toBe(block)
        expect(column[(height + 1) * AREA + i]).toBe(Block.Air)
        expect(terrain.forestCoverage(x, z, height, block)).toBe(0)
        heights.push(height)
        materials.add(block)
      }
    }
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(5)
    expect(materials.size).toBeGreaterThan(1)
    profiles.add(heights.join())
    surfaces.add([...materials].sort().join())
  }
  expect(profiles.size).toBe(5)
  expect(surfaces.size).toBe(5)
})

test('a lunar survey has no sea, forest, transit network or terrestrial residents', () => {
  const terrain = moon('eisnadeln')
  expect(terrain.metro).toBeUndefined()
  expect(terrain.cableways).toEqual([])
  expect(terrain.lakes).toEqual([])
  expect(terrain.rivers).toEqual([])
  expect(terrain.caveEntrances).toEqual([])
  expect(terrain.accessRoutes).toEqual([])
  const trees: unknown[] = []
  terrain.visitTrees(-60, -60, 60, 60, tree => trees.push(tree))
  expect(trees).toEqual([])
  expect(npcSettlements(terrain)).toEqual([])
  expect(new MobCamps(terrain, 'Antares').near(0, 0, 512)).toEqual([])
})

test('lunar weather stays still and starry, with a solid boundary instead of offshore water', () => {
  for (const biome of biomes) {
    const world = new World(biome, 'Antares', [], GENERATOR_VERSION, true, undefined, 512, 'oval', biome)
    const { weather } = new IslandSimulation(world)
    for (const time of [0, 100, 561, 2854]) {
      expect(weather.sample(time, 90)).toMatchObject({ cloud: 0, wind: 0, rain: 0, snow: 0, fog: 0, sky: { stars: 1 } })
      expect(weather.windAt(time)).toEqual([0, 0])
    }
    expect(world.read(world.max + 1, 25, 0)).toBe(Block.Base)
    expect(world.submerged(world.max + 1, 25, 0)).toBe(false)
  }
})
