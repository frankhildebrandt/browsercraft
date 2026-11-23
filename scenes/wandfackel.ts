import { Block } from '../src/world/block-ids'
import { torchPlacement } from '../src/world/torch-state'
import { maple, woodVariant } from '../src/world/wood-species'
import { defineScene } from '../tools/scenes/scene'
import { FLAT_FLOOR_Y } from '../tools/scenes/scene-world'

const y = FLAT_FLOOR_Y + 1
const mapleTorch = woodVariant(Block.Torch, maple)

export default defineScene(() => ({
  chunks: { x: [-1, 0], z: [-1, 0] },
  build(scene) {
    scene.fill([-3, y - 1, -3], [3, y - 1, 2], Block.CutStone)
    scene.fill([-3, y, 2], [3, y + 3, 2], Block.Stone)
    scene.write(0, y + 1, 1, torchPlacement(mapleTorch, [0, 0, -1]))
    scene.write(-2, y, 1, mapleTorch)
    scene.advance(30)
  },
  views: [{ name: 'halterung', eye: [2.14, y + 1.62, -.71], target: [.45, y + 1.48, 1.72], time: 358 }],
}))
