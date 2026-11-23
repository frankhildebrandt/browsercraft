import { Block } from '../src/world/block-ids'
import { chunkOf } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(() => {
  const island = { seed: 'alpen:Graubünden-3~reich', width: 768, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape)
  const [x, y, z] = terrain.dock.trailHead
  const markers = [...terrain.trailSignBlocks()].filter(([, block]) => block === Block.TrailSign)
  const [sign] = markers.map(([cell]) => cell).sort((a, b) =>
    Math.hypot(a[0] - x, a[2] - z) - Math.hypot(b[0] - x, b[2] - z))
  const cx = chunkOf(x), cz = chunkOf(z)
  return {
    island, lod: 'high', chunks: { x: [cx - 3, cx + 3], z: [cz - 4, cz + 2] },
    views: [
      { name: 'weg-vom-steg', eye: [x + .5, y + 2.6, z + 4], target: [sign[0] + .5, sign[1] + .45, sign[2] + .5],
        time: 128, weather: 'clear' },
    ],
    expected: { gipfelwege: 2, wegweiser: true },
    build: () => ({ gipfelwege: terrain.hikingTrails.length, wegweiser: markers.length >= 3 }),
  }
})
