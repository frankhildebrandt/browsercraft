import { Block } from '../src/world/block-ids'
import { defineScene } from '../tools/scenes/scene'
import { FLAT_FLOOR_Y } from '../tools/scenes/scene-world'
import type { Vec3 } from '../src/world/grid'

const floor = FLAT_FLOOR_Y + 1
export const lightCell: Vec3 = [5, floor, 7]
export const eye: Vec3 = [5.5, floor + 1.5, 1.5]

export default defineScene(parameters => {
  const opening = parameters.choice('durchgang', 'offen', ['offen', 'zu']) === 'offen'
  return {
    chunks: { x: [0, 0], z: [0, 0] },
    build(scene) {
      scene.fill([0, floor - 1, 0], [10, floor + 4, 10], Block.Stone)
      scene.fill([1, floor, 1], [9, floor + 2, 9], Block.Air)
      scene.fill([opening ? 4 : 1, floor, 5], [9, floor + 2, 5], Block.Stone)
      scene.write(...lightCell, Block.Torch)
    },
    views: [
      { name: 'gang', eye, target: [3.1, floor + .8, 5.5] },
      { name: 'schraeg', eye, target: [1.8, floor + .8, 3.8] },
      { name: 'zurueck', eye, target: [6.1, floor + .8, 0] },
    ],
  }
})
