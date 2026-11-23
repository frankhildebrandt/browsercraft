import { Block } from '../src/world/block-ids'
import { torchPlacement } from '../src/world/torch-state'
import { defineScene } from '../tools/scenes/scene'

/** Rebuild a low passage with two wall torches and the reported walking offsets. */
export default defineScene(parameters => {
  const lamp = parameters.choice('hinten', 'an', ['an', 'aus'])
  return {
    chunks: { x: [0, 0], z: [-1, 0] },
    build(scene) {
      scene.fill([0, 31, -5], [7, 34, 11], Block.Stone)
      scene.fill([2, 32, -5], [4, 33, 10], Block.Air)
      scene.fill([2, 32, 6], [2, 33, 6], Block.Stone)
      scene.fill([3, 32, 7], [4, 33, 7], Block.Stone)
      scene.fill([3, 32, 7], [3, 33, 7], Block.Air)
      scene.fill([5, 32, 2], [5, 33, 3], Block.Air)
      scene.write(2, 33, 2, torchPlacement(Block.Torch, [1, 0, 0]))
      if (lamp === 'an') scene.write(4, 33, 8, torchPlacement(Block.Torch, [-1, 0, 0]))
    },
    views: [
      { name: 'erster-blick', eye: [3.4, 32.62, -2.2], target: [3.35, 32.50, 7] },
      { name: 'zweiter-blick', eye: [3.3, 32.62, -2.5], target: [3.3, 32.46, 7] },
    ],
  }
})
