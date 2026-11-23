import { Block } from '../src/world/block-ids'
import type { Vec3 } from '../src/world/grid'
import { defineScene } from '../tools/scenes/scene'

export const lightCell: Vec3 = [4, 32, -5]
export const eyePositions: Vec3[] = [6.4, 6.5, 6.7].map(z => [-.7, 32.62, z])

/** Match the reported eye height and sub-voxel offsets at a translated chunk edge. */
export default defineScene(parameters => {
  const open = parameters.choice('durchgang', 'offen', ['offen', 'zu']) === 'offen'
  return {
    chunks: { x: [-1, 1], z: [-1, 1] },
    build(scene) {
      scene.fill([-8, 31, -13], [22, 34, 30], Block.Stone)
      scene.fill([-7, 32, -12], [21, 33, 29], Block.Air)
      scene.fill([0, 32, -12], [0, 33, 29], Block.Stone)
      if (open) scene.fill([0, 32, 5], [0, 33, 5], Block.Air)
      scene.write(...lightCell, Block.Torch)
    },
    views: eyePositions.map((eye, index) => ({ name: `position-${index + 1}`, eye, target: [.38, 32.79, 5.32] })),
  }
})
