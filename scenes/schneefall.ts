import { Block } from '../src/world/block-ids'
import { defineScene } from '../tools/scenes/scene'
import type { SceneView } from '../tools/scenes/scene'
import { FLAT_FLOOR_Y } from '../tools/scenes/scene-world'

const floor = FLAT_FLOOR_Y
const view: Omit<SceneView, 'name'> = { eye: [10, floor + 9, 12], target: [-1, floor, 1], time: 106, weatherTime: 47 }

/** Compare powder on stone, grass and a roof with the sheltered floor below it. */
export default defineScene(() => ({
  chunks: { x: [-2, 1], z: [-2, 1] },
  views: [
    { ...view, name: 'klar' },
    { ...view, name: 'schneefall', weather: 'snow' },
    { ...view, name: 'schneesturm', weather: 'blizzard' },
    { ...view, name: 'unter-dach', eye: [1, floor + 2.6, 2.5], target: [0, floor + .5, -1], weather: 'blizzard' },
  ],
  build(scene) {
    scene.fill([-7, floor, -4], [6, floor, 5], Block.CutStone)
    scene.fill([-4, floor + 1, -3], [-4, floor + 4, -3], Block.Log)
    scene.fill([3, floor + 1, -3], [3, floor + 4, -3], Block.Log)
    scene.fill([-4, floor + 1, 2], [-4, floor + 4, 2], Block.Log)
    scene.fill([3, floor + 1, 2], [3, floor + 4, 2], Block.Log)
    scene.fill([-4, floor + 4, -3], [3, floor + 4, 2], Block.Boards)
    scene.fill([-7, floor + 1, -6], [-5, floor + 2, -6], Block.SnowyGranite)
  },
}))
