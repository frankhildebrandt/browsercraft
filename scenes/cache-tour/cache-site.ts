import type { IslandBiome } from '../../src/world/biomes'
import { chunkOf, type Vec3 } from '../../src/world/grid'
import type { IslandPrefab } from '../../src/world/prefabs/island/island-prefab'
import type { IslandWidth } from '../../src/world/island-size'
import { Terrain } from '../../src/world/terrain'
import type { SceneParameters } from '../../tools/scenes/parameters'
import type { SceneArea } from '../../tools/scenes/scene-world'

export type CacheExample = readonly [IslandBiome, number]

export interface CacheSiteSpec {
  /** Islands known to carry the prefab, picked with the `variante` parameter. */
  examples: readonly CacheExample[]
  /** Prefab name used in the island seed, e.g. `Gezeitenarkade`. */
  name: string
  /** Design id of the prefab to look up on the island. */
  design: string
  /** Error shown when the island no longer carries the prefab. */
  missing: string
  /** Island width, 512 blocks unless the prefab needs a larger island. */
  width?: IslandWidth
}

/** Generate the chosen example island and find the prefab the scene walks through. */
export function cacheSite(parameters: SceneParameters,
  { examples, name, design, missing, width = 512 }: CacheSiteSpec) {
  const [biome, seed] = examples[parameters.integer('variante', 0, 0, examples.length - 1)]
  const island = { seed: `${biome}:${name} ${seed}~reich`, biome, width, shape: 'oval' as const }
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const site = terrain.prefabs.find(prefab => prefab.design.id === design)
  if (!site) throw new Error(missing)
  return { island, terrain, site }
}

/** Map local prefab cells to the world position of their floor centre. */
export function cellCentre(site: IslandPrefab) {
  return (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = site.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
}

/** Lift a camera position so it stays at least `clearance` blocks above the terrain below it. */
export function overlook(terrain: Terrain, eye: Vec3, clearance: number): Vec3 {
  const [x, y, z] = eye
  return [x, Math.max(y, terrain.surface(Math.floor(x), Math.floor(z)) + clearance), z]
}

/** Square chunk window of `radius` chunks around the prefab origin. */
export function around(site: IslandPrefab, radius: number): SceneArea {
  const [cx, cz] = [chunkOf(site.x), chunkOf(site.z)]
  return { x: [cx - radius, cx + radius], z: [cz - radius, cz + radius] }
}

/** Standing position on top of the prefab's first access point. */
export function entranceOf(site: IslandPrefab): Vec3 {
  const [{ at: [x, ground, z] }] = site.accessPoints
  return [x + .5, ground + 1, z + .5]
}
