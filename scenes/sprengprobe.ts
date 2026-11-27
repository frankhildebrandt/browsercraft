import { Block } from '../src/world/block-ids'
import type { Vec3 } from '../src/world/grid'
import { FLAT_FLOOR_Y } from '../tools/scenes/scene-world'
import { defineScene } from '../tools/scenes/scene'

const ground = FLAT_FLOOR_Y
const lying: Vec3 = [4, ground + 1, 6]
const burning: Vec3 = [7, ground + 1, 6]
const blasted: Vec3 = [8, ground + 1, 12]

/**
 * TNT on a flat meadow beside a small boarded shed: a charge lying ready, a burning charge in its white pulse and, with
 * `krater=1`, the crater a third charge blew into meadow, earth, stone and the shed's wall after the gravity settled.
 */
export default defineScene(parameters => {
  const crater = parameters.integer('krater', 0, 0, 1) === 1
  return {
    chunks: { x: [0, 1], z: [0, 1] },
    build: scene => {
      scene.fill([5, ground + 1, 13], [11, ground + 3, 13], Block.Boards)
      scene.fill([6, ground + 4, 12], [10, ground + 4, 14], Block.Sand)
      scene.write(...lying, Block.Tnt)
      scene.write(...blasted, Block.Tnt)
      if (!crater) return
      const reason = scene.simulation.explosives.prime(blasted)
      if (reason) throw new Error(reason)
      scene.advance(60 * 7)
    },
    charges: () => crater ? [] : [{ cell: burning, remaining: 2 }],
    views: [
      { name: crater ? 'krater' : 'ladungen', eye: [1.5, ground + 4.2, 2.5], target: [7, ground + .8, 9] },
      { name: crater ? 'krater-nah' : 'ladungen-nah', eye: [6, ground + 2.6, 3.2], target: [6.5, ground + 1.2, 6.5] },
    ],
  }
})
