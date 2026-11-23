import { chunkOf } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(() => {
  const island = { seed: 'alpen:Graubünden-3~reich', width: 768, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape)
  const trail = terrain.hikingTrails[1]
  const [x, y, z] = trail.ascent[Math.floor(trail.ascent.length * .5)]
  const cx = chunkOf(x), cz = chunkOf(z)
  return {
    island, lod: 'high', chunks: { x: [cx - 4, cx + 4], z: [cz - 4, cz + 4] },
    views: [
      { name: 'grat', eye: [x - 23, Math.max(y + 25, terrain.surface(x - 23, z + 17) + 4), z + 17],
        target: [x, y, z], time: 133, weather: 'clear' },
    ],
    build: () => ({ breite: trail.cross.configuration.get('Wegbreite') ?? '',
      geländer: [...terrain.trailRailBlocks()].length }),
  }
})
