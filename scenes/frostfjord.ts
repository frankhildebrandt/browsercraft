import { Block } from '../src/world/block-ids'
import { WATERLINE } from '../src/world/ocean'
import { waterSurfaceAt } from '../src/world/water-surface'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const ticks = parameters.integer('ticks', 150, 0, 3600)
  return {
    island: { seed: 'd4d3692c-5752-4a8a-b93a-354eea5cccf7', width: 512, shape: 'tee', biome: 'frostfjord' },
    chunks: { x: [1, 4], z: [7, 9] },
    expected: { abgebautesEis: 36, wasserLinks: WATERLINE, wasserRechts: WATERLINE, unterWasser: true },
    build(scene) {
      const { world } = scene
      const y = WATERLINE
      let abgebautesEis = 0
      for (let x = 40; x <= 51; x++) for (let z = 141; z <= 143; z++) {
        if (world.baseAt(x, y, z) === Block.Ice && world.set(x, y, z, Block.Air)) abgebautesEis++
      }
      scene.advance(ticks)
      return {
        abgebautesEis,
        wasserLinks: y - 1 + waterSurfaceAt(world.voxelAt, 47.99, y - 1, 142.5),
        wasserRechts: y - 1 + waterSurfaceAt(world.voxelAt, 48.01, y - 1, 142.5),
        unterWasser: world.submerged(48, y - .01, 142.5),
      }
    },
    views: [
      { name: 'ufer', eye: [42, 36.4, 148], target: [46.5, 30, 142.5] },
      { name: 'wasserlinie', eye: [43.4, 30.12, 142.5], target: [50.6, 30.36, 142.5] },
      { name: 'unterwasser', eye: [45.8, 29.72, 142.5], target: [50.5, 30.04, 142.6] },
    ],
  }
})
