import { describe, expect, test } from 'vitest'
import { validSlot } from '../src/game/inventory'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { bodyClear } from '../src/game/player'
import { initialPrefabChests } from '../src/game/prefab-chests'
import { Block } from '../src/world/block-ids'
import { MOON_GENERATOR_VERSION } from '../src/world/grid'
import { moonBiomes, type MoonBiome } from '../src/world/moon/biomes'
import { moonPrefabs } from '../src/world/moon/prefabs/catalog'
import { LunarSurvey } from '../src/world/moon/prefabs/survey'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import { Terrain } from '../src/world/terrain'
import { moon, moonReader, siteCells, siteWorld } from './support/lunar-site'

const biomes = Object.keys(moonBiomes) as MoonBiome[]
/** On Selene-10 and Selene-92 landmarks once found no ground, on Probe-43 and Probe-62 none that visitors could walk to. */
const seeds = ['Selene-0', 'Selene-1', 'Selene-2', 'Selene-3', 'Selene-10', 'Selene-92', 'Probe-43', 'Probe-62']

test('lunar designs have their own ids and never enter the island catalogue', () => {
  const ids = biomes.flatMap(biome => moonPrefabs[biome].map(({ design }) => design.id))
  expect(new Set(ids).size).toBe(ids.length)
  expect(islandPrefabCatalog.designs.filter(({ id }) => ids.includes(id))).toEqual([])
  for (const biome of biomes) for (const { design } of moonPrefabs[biome]) {
    expect(design.lore.stories.length, design.id).toBeGreaterThanOrEqual(2)
  }
})

test('moons of the previous generator keep their empty landscape', () => {
  for (const biome of biomes) {
    expect(new Terrain('Selene-1', MOON_GENERATOR_VERSION, 512, 'oval', biome).prefabs).toEqual([])
  }
})

describe.each(biomes)('finds on the %s moon', biome => {
  test('every design finds ground on every moon, clear of the station, the rim and the other finds', () => {
    for (const seed of seeds) {
      const terrain = moon(biome, seed), { prefabs } = terrain
      for (const { design, copies = 1, distinct } of moonPrefabs[biome]) {
        const sites = prefabs.filter(site => site.design === design)
        expect(sites, `${design.id} auf ${seed}`).toHaveLength(copies)
        if (distinct) expect(new Set(sites.map(site => site.configuration.get(distinct))).size, `${design.id} auf ${seed}`).toBe(copies)
      }
      for (const [index, site] of prefabs.entries()) {
        expect(terrain.dock.reserves(site.minX - 2, site.maxX + 2, site.minZ - 2, site.maxZ + 2), site.design.id).toBe(false)
        expect(Math.min(...[site.minX, site.minZ].map(v => v + 256), ...[site.maxX, site.maxZ].map(v => 255 - v))).toBeGreaterThan(28)
        for (const other of prefabs.slice(index + 1)) {
          expect(site.minX > other.maxX || site.maxX < other.minX || site.minZ > other.maxZ || site.maxZ < other.minZ,
            `${site.design.id} und ${other.design.id} auf ${seed}`).toBe(true)
        }
      }
    }
  }, 60_000)

  test('chunks, distant view, discovery and chests agree on what stands there', () => {
    for (const seed of seeds.slice(0, 3)) {
      const terrain = moon(biome, seed), read = moonReader(terrain)
      const chests = new Set(initialPrefabChests(terrain).map(([cell]) => cell))
      expect(chests.size).toBe(terrain.prefabs.reduce((sum, site) => sum + site.chests.length, 0))
      for (const site of terrain.prefabs) {
        const { id } = site.design
        expect(terrain.prefabAt([site.x + .5, site.y + 1, site.z + .5]), id).toBe(site)
        for (const [[x, y, z], block] of site.overview()) {
          if (read(x, y, z) !== block) expect.fail(`${id}: ${[x, y, z]} ist ${read(x, y, z)} statt ${block}`)
        }
        for (const { at: [x, y, z], loot } of site.chests) {
          expect(read(x, y, z)).toBe(Block.Chest)
          expect(loot.filter(stack => !validSlot(stack)), id).toEqual([])
        }
      }
    }
  }, 60_000)

  test('visitors can stand at each entrance on firm ground', () => {
    for (const seed of seeds.slice(0, 3)) {
      const terrain = moon(biome, seed), read = moonReader(terrain)
      for (const site of terrain.prefabs) {
        expect(site.accessPoints.length, site.design.id).toBeGreaterThan(0)
        for (const { at: [x, y, z] } of site.accessPoints) {
          expect(bodyClear([x + .5, y + 1, z + .5], read), `${site.design.id} auf ${seed}: Kopfraum`).toBe(true)
          expect(bodyClear([x + .5, y + .9, z + .5], read), `${site.design.id} auf ${seed}: Boden`).toBe(false)
        }
      }
    }
  }, 60_000)

  test('visitors walk from the station to every landmark and to almost every other find, and back again', () => {
    const remote: string[] = []
    for (const seed of seeds) {
      const terrain = moon(biome, seed), survey = new LunarSurvey((x, z) => terrain.surface(x, z), 256)
      for (const { design, accessPoints } of terrain.prefabs) {
        if (accessPoints.every(({ at: [x, , z] }) => survey.reachable(x, z))) continue
        expect(design.landmark, `${design.id} auf ${seed}`).not.toBe(true)
        remote.push(`${design.id} auf ${seed}`)
      }
    }
    expect(remote.length, remote.join(', ')).toBeLessThanOrEqual(1)
  }, 60_000)

  test.each(moonPrefabs[biome].map(({ design }) => [design.id]))('%s neither crumbles nor leaks once the world wakes up', id => {
    const changes = new Set<string>()
    for (const seed of seeds.slice(0, 3)) for (const site of moon(biome, seed).prefabs.filter(({ design }) => design.id === id)) {
      const world = siteWorld(biome, seed, site)
      const before = Array.from(siteCells(site), cell => world.voxelAt(...cell))
      for (const cell of siteCells(site)) if (world.voxelAt(...cell) === Block.Water) world.water.wake(...cell)
      for (let step = 0; step < 8 / SIMULATION_STEP; step++) {
        world.gravity.advance(SIMULATION_STEP)
        world.water.advance(SIMULATION_STEP)
      }
      for (const [index, [x, y, z]] of [...siteCells(site)].entries()) {
        const now = world.voxelAt(x, y, z)
        if (now === before[index]) continue
        const [wx, , wz] = [x - site.x, 0, z - site.z], turn = [[wx, wz], [wz, -wx], [-wx, -wz], [-wz, wx]][site.rotation]
        changes.add(`${turn[0]},${y - site.y},${turn[1]}: ${before[index]} > ${now}`)
      }
    }
    expect([...changes].slice(0, 40), `${changes.size} veränderte Zellen (lokal)`).toEqual([])
  }, 120_000)
})
