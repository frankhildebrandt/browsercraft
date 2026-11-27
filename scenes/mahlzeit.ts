import { Block } from '../src/world/block-ids'
import { foods } from '../src/world/foods'
import { defineScene } from '../tools/scenes/scene'
import type { SceneView } from '../tools/scenes/scene'
import { FLAT_FLOOR_Y } from '../tools/scenes/scene-world'

const y = FLAT_FLOOR_Y + 1
const shapes = [...new Set(foods.map(food => food.shape))]

/** First-person food of every silhouette at rest, and one food raised to the mouth while eating. */
export default defineScene(parameters => {
  const bite = parameters.integer('biss', 10, 0, 100) / 100
  const eaten = foods.find(food => food.shape === parameters.choice('form', 'brush', shapes))!
  const view = { eye: [0, y + 1.62, 3] as [number, number, number], target: [0, y + 1.2, -3] as [number, number, number], time: 150 }
  const views: SceneView[] = [
    ...shapes.map(shape => ({ ...view, name: `halten-${shape}`, hand: foods.find(food => food.shape === shape)!.item })),
    { ...view, name: 'essen', hand: eaten.item, bite },
  ]
  return {
    chunks: { x: [-1, 0], z: [-1, 0] },
    build(scene) {
      scene.fill([-6, y - 1, -6], [6, y - 1, 6], Block.Meadow)
      scene.fill([-6, y, -6], [6, y + 2, -6], Block.Boards)
      scene.advance(30)
    },
    views,
  }
})
