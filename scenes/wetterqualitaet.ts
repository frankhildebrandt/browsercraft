import { weatherProfiles, type WeatherQuality } from '../src/render/weather-quality'
import { Block } from '../src/world/block-ids'
import { defineScene } from '../tools/scenes/scene'
import type { SceneView } from '../tools/scenes/scene'
import { FLAT_FLOOR_Y } from '../tools/scenes/scene-world'

const floor = FLAT_FLOOR_Y
const qualities = Object.keys(weatherProfiles) as WeatherQuality[]

export default defineScene(parameters => {
  const weather = parameters.choice('wetter', 'rain', ['rain', 'monsoonStorm', 'snow', 'blizzard', 'fog', 'sandstorm', 'clear', 'overcast'] as const)
  const fireflies = parameters.choice('effekt', 'normal', ['normal', 'gluehwuermchen']) === 'gluehwuermchen'
  const view: Omit<SceneView, 'name'> = fireflies
    ? { eye: [-.25, floor + 2.30, 9], target: [-1, floor + 1.16, -6], time: 348, weatherTime: 96.4, weather: 'clear', effect: 'fireflies' }
    : { eye: [-7, floor + 2.6, 10], target: [2, floor + 2, -8], time: 84, weatherTime: 73, weather }
  const views: SceneView[] = qualities.map(weatherQuality => ({ ...view, name: weatherQuality, graphics: { weatherQuality } }))
  if (fireflies) {
    views.push({ ...view, name: 'aus', effect: 'none' })
    views.push({ ...view, name: 'klassisch', graphics: { shader: 'classic' } })
  }
  return {
    chunks: { x: [-2, 1], z: [-2, 1] },
    views,
    build(scene) {
      if (fireflies) {
        for (const [x, z] of [[-11, -3], [-7, -6], [-3, -3], [-8, 1], [1, -10]]) {
          scene.fill([x, floor + 1, z], [x, floor + 5, z], Block.Log)
          scene.fill([x - 2, floor + 4, z - 2], [x + 2, floor + 6, z + 2], Block.Leaves)
        }
        return
      }
      scene.fill([-8, floor, -8], [9, floor, 12], Block.CutStone)
      scene.fill([4, floor + 1, -8], [10, floor + 4, -8], Block.Stone)
      scene.fill([8, floor + 1, -7], [10, floor + 3, -6], Block.Boards)
      scene.fill([-6, floor + 1, 0], [-6, floor + 3, 0], Block.Log)
      scene.fill([-3, floor + 1, -4], [-3, floor + 3, -4], Block.Log)
      scene.fill([-6, floor + 4, -4], [-3, floor + 4, 0], Block.Boards)
    },
  }
})
