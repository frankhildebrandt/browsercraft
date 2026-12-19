import { expect } from 'vitest'
import { Block } from '../../src/world/block-ids'
import { AREA, GENERATOR_VERSION, chunkOf, columnIndex, localOf, type Vec3 } from '../../src/world/grid'
import type { MoonBiome } from '../../src/world/moon/biomes'
import { LUNAR_GRAVITY } from '../../src/world/moon/gravity'
import type { IslandPrefab } from '../../src/world/prefabs/island/island-prefab'
import { Terrain } from '../../src/world/terrain'
import { World } from '../../src/world/world'
import { accessStart, tour } from './prefab-tour'

export const moon = (biome: MoonBiome, seed: string) => new Terrain(seed, GENERATOR_VERSION, 512, 'oval', biome)

/** Read final voxels of a moon from its generated chunks, loading each chunk once. */
export function moonReader(terrain: Terrain) {
  const columns = new Map<string, Uint16Array>()
  return (x: number, y: number, z: number): number => {
    const cx = chunkOf(x), cz = chunkOf(z), key = `${cx},${cz}`
    let data = columns.get(key)
    if (!data) columns.set(key, data = terrain.generate(cx, cz))
    return y < 0 || y * AREA >= data.length ? Block.Air : data[columnIndex(localOf(x), y, localOf(z))]
  }
}

/** Every placed example of a design on the moons `Selene-0` to `Selene-<count - 1>`, with a reader for its moon. */
export function* lunarSites(biome: MoonBiome, id: string, count = 6) {
  for (let i = 0; i < count; i++) {
    const terrain = moon(biome, `Selene-${i}`)
    const read = moonReader(terrain)
    for (const site of terrain.prefabs) if (site.design.id === id) yield { seed: i, terrain, site, read }
  }
}

type Routes = Readonly<Record<string, readonly Vec3[]>>

/** Walk every route on every example of a design and return how many different looks were seen on the way. */
export function walkSites(biome: MoonBiome, id: string, routes: Routes | ((site: IslandPrefab) => Routes)) {
  const looks = new Set<string>()
  for (const { seed, site, read } of lunarSites(biome, id)) {
    for (const [goal, stops] of Object.entries(typeof routes === 'function' ? routes(site) : routes)) {
      expect(tour(site, read, accessStart(site), stops, LUNAR_GRAVITY), `${id}, ${goal} auf Selene-${seed}`).toBe('angekommen')
    }
    looks.add([...site.configuration.values()].join())
  }
  return looks.size
}

/** Load a site into a running world with everything written in and right beside it. */
export function siteWorld(biome: MoonBiome, seed: string, site: IslandPrefab) {
  const world = new World('moon-site', seed, [], GENERATOR_VERSION, true, undefined, 512, 'oval', biome)
  for (let cz = chunkOf(site.minZ - 1); cz <= chunkOf(site.maxZ + 1); cz++) {
    for (let cx = chunkOf(site.minX - 1); cx <= chunkOf(site.maxX + 1); cx++) {
      world.acceptData(cx, cz, world.request(cx, cz).revision, world.terrain.generate(cx, cz))
    }
  }
  return world
}

/** Every cell in and right round the volume of a site. */
export function* siteCells({ minX, maxX, minY, topY, minZ, maxZ }: IslandPrefab): IterableIterator<Vec3> {
  for (let y = Math.max(1, minY - 1); y <= topY + 1; y++) {
    for (let z = minZ - 1; z <= maxZ + 1; z++) for (let x = minX - 1; x <= maxX + 1; x++) yield [x, y, z]
  }
}
