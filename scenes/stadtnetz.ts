import { Block } from '../src/world/block-ids'
import { chunkOf } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(() => {
  const island = { seed: 'urban:Quartier 4~normal', width: 1024, shape: 'oval', biome: 'urban' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const { districts, roads } = terrain.urban!
  const [main, village] = districts
  const [road] = roads.paths
  const [x, y, z] = road[Math.floor(road.length / 2)]
  return {
    island, detailDistance: 16,
    chunks: { x: [chunkOf(-main.radius - 16), chunkOf(village.x + village.radius + 16)],
      z: [chunkOf(-main.radius - 16), chunkOf(Math.max(main.radius, village.z + village.radius) + 48)] },
    expected: { orte: 2, landstrassen: 1, asphalt: true },
    build({ world }) {
      return {
        orte: districts.length,
        landstrassen: roads.paths.length,
        asphalt: world.baseAt(x, world.terrain.surface(x, z), z) === Block.Asphalt,
        gebaeude: terrain.prefabs.filter(p => p.design.site === 'urban').length,
      }
    },
    views: [
      { name: 'region', eye: [113, 249, 75], target: [113, 37, 35], time: 135, weather: 'clear' },
      { name: 'landstrasse', eye: [x - 13, y + 6, z - 12], target: [village.x, village.height, village.z], time: 135, weather: 'clear' },
    ],
  }
})
