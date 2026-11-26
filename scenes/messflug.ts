import { DockLayout } from '../src/world/dock'
import { chunkOf } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import { OCEAN_SURFACE } from '../src/world/ocean'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'
import type { SceneView } from '../tools/scenes/scene'

/** Chunk radius the game loads at its default view distance. */
const VIEW_DISTANCE = 4

/**
 * Benchmark route over Morgenbucht: from the dock over the shore and the watch tower up the hillside, then
 * back towards the sea. `route=stand` keeps the camera still at the dock to measure idle frames.
 */
export default defineScene(parameters => {
  const route = parameters.choice('route', 'flug', ['flug', 'stand'] as const)
  const weather = parameters.choice('wetter', 'clouds', ['clear', 'clouds', 'rain'] as const)
  const island = { seed: 'Morgenbucht', biome: 'temperate', width: 768, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const dock = new DockLayout(island.seed, (x, z) => terrain.surface(x, z), island.width)
  const watch = terrain.prefabs.find(prefab => prefab.design.name === 'Stille Wache')!
  const above = (x: number, z: number, height: number): Vec3 => [x + .5, Math.max(OCEAN_SURFACE, terrain.surface(x, z)) + height, z + .5]
  const [dockX, , dockZ] = dock.moored
  const pier = above(Math.round(dockX) - 6, Math.round(dockZ) + 10, 4)
  const shore = above(-20, 230, 9)
  const tower = above(watch.x + 14, watch.z + 12, 22)
  const hillside = above(-30, 110, 14)
  const ridge = above(10, 80, 26)
  const conditions = { time: 140, weather, weatherTime: 64 } satisfies Partial<SceneView>
  const flight: SceneView[] = [
    { name: 'steg', eye: pier, target: shore, ...conditions },
    { name: 'ufer', eye: shore, target: [watch.x, watch.y + 3, watch.z], ...conditions },
    { name: 'wache', eye: tower, target: hillside, ...conditions },
    { name: 'hang', eye: hillside, target: ridge, ...conditions },
    { name: 'kamm', eye: ridge, target: [dockX, OCEAN_SURFACE, dockZ], ...conditions },
  ]
  const views = route === 'stand' ? [flight[0]] : flight
  const xs = views.map(view => chunkOf(view.eye[0])), zs = views.map(view => chunkOf(view.eye[2]))
  return {
    island, lod: 'standard', detailDistance: VIEW_DISTANCE,
    chunks: { x: [Math.min(...xs) - VIEW_DISTANCE, Math.max(...xs) + VIEW_DISTANCE],
      z: [Math.min(...zs) - VIEW_DISTANCE, Math.max(...zs) + VIEW_DISTANCE] },
    views,
  }
})
