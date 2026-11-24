import { Block } from '../src/world/block-ids'
import { torchPlacement } from '../src/world/torch-state'
import { maple, woodVariant } from '../src/world/wood-species'
import { defineScene } from '../tools/scenes/scene'
import type { SceneView } from '../tools/scenes/scene'
import { FLAT_FLOOR_Y } from '../tools/scenes/scene-world'

const y = FLAT_FLOOR_Y + 1
const mapleTorch = woodVariant(Block.Torch, maple)

export default defineScene(parameters => {
  const comparison = parameters.choice('texturen', 'standard', ['standard', 'vergleich', 'nahdetails'])
  const view: SceneView = { name: 'halterung', eye: [2.14, y + 1.62, -.71], target: [.45, y + 1.48, 1.72], time: 358 }
  const fixed = { ...view, weatherTime: 78 }
  const views: SceneView[] = comparison === 'vergleich' ? [
    { ...fixed, name: 'texturen-hoch', graphics: { textureQuality: 'high' } },
    { ...fixed, name: 'texturen-mittel', graphics: { textureQuality: 'medium' } },
    { ...fixed, name: 'texturen-niedrig', graphics: { textureQuality: 'low' } },
    { ...fixed, name: 'texturen-wieder-hoch', graphics: { textureQuality: 'high' } },
  ] : [view]
  if (comparison === 'nahdetails') {
    const near: SceneView = { ...fixed, eye: [.31, y + 1.53, 1.62], target: [.38, y + 1.56, 2], time: 92 }
    views.splice(0, views.length, { ...near, name: 'nah-standard' },
      { ...near, name: 'nah-256', graphics: { textureQuality: 'detail256' } },
      { ...near, name: 'nah-512', graphics: { textureQuality: 'detail512' } },
      { ...near, name: 'nah-1024', graphics: { textureQuality: 'detail1024' } })
  }
  return {
    chunks: { x: [-1, 0], z: [-1, 0] },
    build(scene) {
      scene.fill([-3, y - 1, -3], [3, y - 1, 2], Block.CutStone)
      scene.fill([-3, y, 2], [3, y + 3, 2], Block.Stone)
      scene.write(0, y + 1, 1, torchPlacement(mapleTorch, [0, 0, -1]))
      scene.write(-2, y, 1, mapleTorch)
      scene.advance(30)
    },
    views,
  }
})
