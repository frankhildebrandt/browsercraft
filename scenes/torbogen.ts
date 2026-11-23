import { Block } from '../src/world/block-ids'
import { defineScene } from '../tools/scenes/scene'
import { FLAT_FLOOR_Y } from '../tools/scenes/scene-world'
import { StoneArch } from './prefabs/stone-arch'

const stones = { sandstein: Block.SandstoneCarving, basalt: Block.BasaltBricks, marmor: Block.MarbleTiles }

export default defineScene(parameters => {
  const span = parameters.integer('breite', 7, 3, 15)
  const material = parameters.choice('material', 'sandstein', ['sandstein', 'basalt', 'marmor'])
  const y = FLAT_FLOOR_Y + 1
  return {
    chunks: { x: [-1, 1], z: [-1, 1] },
    expected: { durchgangFrei: true },
    build(scene) {
      scene.fill([-3, y - 1, -9], [3, y - 1, 11], Block.CutStone)
      scene.fill([-2, y - 1, -9], [2, y - 1, 11], Block.SlateMosaic)
      scene.place(new StoneArch([0, y, 0], span, stones[material]))
      return { lichteBreite: span, durchgangFrei: scene.world.read(0, y + 2, 0) === Block.Air }
    },
    views: [
      { name: 'gesamt', eye: [span * .68 + 4, y + 5.5, span * .72 + 9], target: [0, y + 3, 0] },
      { name: 'durchgang', eye: [-1.3, y + 1.65, 6.8], target: [1.2, y + 3.2, -1] },
    ],
  }
})
