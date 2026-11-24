import { Block } from '../src/world/block-ids'
import { defineScene } from '../tools/scenes/scene'
import type { SceneView } from '../tools/scenes/scene'
import { FLAT_FLOOR_Y as floor } from '../tools/scenes/scene-world'

export default defineScene(parameters => {
  const weather = parameters.choice('wetter', 'clear', ['clear', 'fog', 'overcast'] as const)
  const sunlit: Omit<SceneView, 'name'> = {
    eye: [-13, floor + 2.4, 8], target: [7, floor + 3.3, -7],
    time: 13, weatherTime: 62, weather, effect: 'mist',
  }
  const ultra = { weatherQuality: 'ultra' } as const
  const room = { ...sunlit, eye: [-18, floor + 2.4, 6], target: [-24, floor + 2, 1], graphics: ultra } satisfies Omit<SceneView, 'name'>
  const underwater = { ...sunlit, eye: [-10, floor - 1, 22], target: [-10, floor - .4, 13], graphics: ultra } satisfies Omit<SceneView, 'name'>
  return {
    chunks: { x: [-3, 2], z: [-3, 2] },
    views: [
      { ...sunlit, name: 'normal', graphics: { weatherQuality: 'normal' } },
      { ...sunlit, name: 'hoch', graphics: { weatherQuality: 'high' } },
      { ...sunlit, name: 'ultra', graphics: ultra },
      { ...sunlit, name: 'wind', weatherTime: 79, graphics: ultra },
      { ...sunlit, name: 'reduziert', graphics: { weatherQuality: 'high', quality: 'reduced' } },
      { ...sunlit, name: 'startvorschau', previewRadius: 3, graphics: ultra },
      { ...room, name: 'innen' },
      { ...room, name: 'innen-kontrolle', effect: 'none' },
      { ...sunlit, name: 'ufer', eye: [-10, floor + 1.8, 24], target: [-10, floor + 1.6, 7], graphics: ultra },
      { ...underwater, name: 'unterwasser' },
      { ...underwater, name: 'unterwasser-kontrolle', effect: 'none' },
    ],
    build(scene) {
      for (const [x, z, height] of [[-8, -7, 6], [-4, -4, 8], [1, -9, 7], [4, -6, 8], [8, -15, 9], [15, -12, 8]]) {
        scene.fill([x, floor + 1, z], [x, floor + height, z], Block.Log)
        scene.fill([x - 2, floor + height - 2, z - 2], [x + 2, floor + height + 1, z + 2], Block.Leaves)
      }
      scene.fill([5, floor + 1, -1], [6, floor + 6, -1], Block.CutStone)
      scene.fill([2, floor + 1, -6], [3, floor + 6, -6], Block.CutStone)
      scene.fill([2, floor + 6, -6], [6, floor + 6, -1], Block.CutStone)
      scene.fill([-26, floor + 1, -1], [-16, floor + 6, 9], Block.Stone)
      scene.fill([-25, floor + 1, 0], [-17, floor + 5, 8], Block.Air)
      scene.fill([-14, floor, 11], [-1, floor, 26], Block.Air)
      scene.fill([-14, floor - 3, 11], [-1, floor - 1, 26], Block.Water)
    },
  }
})
