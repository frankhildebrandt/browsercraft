import { HEIGHT, chunkOf } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

/** Check the full regional skyline and the voxel surface around its highest major summit. */
export default defineScene(parameters => {
  const format = parameters.choice('format', 'lang', ['lang', 'quadrat'] as const)
  const weather = parameters.choice('wetter', 'clear', ['clear', 'snow', 'blizzard'] as const)
  const width = 10000, depth = format === 'lang' ? 6144 : 10000
  const seed = 'alpen:Hochgrat'
  const terrain = new Terrain(seed, undefined, width, 'oval', 'alpen', depth)
  let peak = { x: 0, y: 0, z: 0 }
  for (let z = terrain.minZ; z <= terrain.maxZ; z += 20) {
    for (let x = terrain.minX; x <= terrain.maxX; x += 20) {
      const y = terrain.surface(x, z)
      if (y > peak.y) peak = { x, y, z }
    }
  }
  const cx = chunkOf(peak.x), cz = chunkOf(peak.z)
  return {
    island: { seed, width, depth, biome: 'alpen', shape: 'oval' }, lod: 'standard',
    chunks: { x: [cx - 4, cx + 4], z: [cz - 4, cz + 4] },
    views: [
      { name: 'region', eye: [1600, HEIGHT - 1, terrain.maxZ * .84], target: [0, 210, 0], meshStage: 'overview', time: 113, weather },
      { name: 'gipfel', eye: [peak.x + 4, peak.y + 31, peak.z + 12],
        target: [peak.x + 390, peak.y * .57, peak.z - 130], meshStage: 'surface', time: 113, weather },
    ],
    build: () => ({ summit: peak.y, eastWest: width, northSouth: depth }),
  }
})
