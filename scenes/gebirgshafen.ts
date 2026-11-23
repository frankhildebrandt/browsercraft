import { chunkOf } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(() => {
  const island = { seed: 'alpen:Graubünden-0~reich', width: 768, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape)
  const { dock } = terrain
  const [x, y, z] = dock.position
  const cx = chunkOf(x), cz = chunkOf(z)
  return {
    island, lod: 'high', chunks: { x: [cx - 5, cx + 5], z: [cz - 6, cz + 2] },
    views: [
      { name: 'anleger', eye: [x, y + 3, z + 18], target: [x, y + 6, z - 63], time: 142, weather: 'clear' },
    ],
    build: () => ({ stegX: x, stegZ: z }),
  }
})
