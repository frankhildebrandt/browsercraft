import { chunkOf, WIDE_TRAILS_GENERATOR_VERSION } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const type = parameters.choice('typ', 'flach', ['flach', 'fels'] as const)
  const seed = type === 'flach' ? 'alpen:Hafen 9' : 'alpen:Hafen 16'
  const island = { seed, width: 1024, shape: 'oval', biome: 'alpen', generator: WIDE_TRAILS_GENERATOR_VERSION } as const
  const terrain = new Terrain(seed, island.generator, island.width, island.shape, island.biome)
  const { dock } = terrain
  const [, y, z] = dock.position
  return {
    island, detailDistance: 12,
    chunks: { x: [-8, 7], z: [chunkOf(z - 180), chunkOf(z + 54)] },
    expected: { kueste: type === 'flach' ? 'Flache Küste' : 'Felsbucht', steg: true },
    build() { return { kueste: terrain.harborProfile!, steg: dock.atLanding(dock.position) } },
    views: [{ name: type, eye: [-34, y + 12, z + 24], target: [0, y + 8, z - 72], time: 160, weather: 'clear' }],
  }
})
