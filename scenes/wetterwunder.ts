import { Block } from '../src/world/block-ids'
import { DAY_LENGTH } from '../src/world/night-sky'
import { defineScene } from '../tools/scenes/scene'
import type { SceneView } from '../tools/scenes/scene'
import { FLAT_FLOOR_Y } from '../tools/scenes/scene-world'

const floor = FLAT_FLOOR_Y
const wonders = ['sunShower', 'hail', 'hailStorm', 'petalStorm', 'glimmerRain', 'diamondDust', 'heatLightning', 'cloudburst', 'showers'] as const
type WonderWeather = typeof wonders[number]

const morning = DAY_LENGTH * .06
const noon = DAY_LENGTH / 4
const night = DAY_LENGTH * .75
/** Look away from the low morning sun, where a rainbow stands. */
const antisolar = { eye: [6, floor + 2.4, -6] as [number, number, number], target: [-10, floor + 6, 8] as [number, number, number] }
/** Look towards the low morning sun, where ice crystals ring it with a halo. */
const sunward = { eye: [-6, floor + 2.4, 6] as [number, number, number], target: [10, floor + 9, -9] as [number, number, number] }
const ground = { eye: [-7, floor + 2.6, 10] as [number, number, number], target: [2, floor + 1.6, -8] as [number, number, number] }

/** Camera, day time and weather clocks that show each phenomenon at its best. */
function viewsOf(weather: WonderWeather): Omit<SceneView, 'name'>[] {
  if (weather === 'sunShower') return [{ ...antisolar, time: morning, weatherTime: 73, weather }]
  if (weather === 'heatLightning') return [2.25, 10.6].map(weatherTime => ({ ...antisolar, time: night, weatherTime, weather }))
  if (weather === 'glimmerRain') return [{ ...ground, time: night - 40, weatherTime: 73, weather }, { ...ground, time: noon, weatherTime: 73, weather }]
  if (weather === 'diamondDust') return [{ ...ground, time: morning + 20, weatherTime: 73, weather }, { ...sunward, time: morning + 20, weatherTime: 73, weather }]
  return [{ ...ground, time: noon, weatherTime: 73, weather }]
}

export default defineScene(parameters => {
  const weather = parameters.choice('wetter', 'sunShower', wonders)
  return {
    chunks: { x: [-2, 1], z: [-2, 1] },
    views: viewsOf(weather).map((view, index) => ({ ...view, name: `${weather}-${index}` })),
    build(scene) {
      scene.fill([-8, floor, -8], [9, floor, 12], Block.CutStone)
      scene.fill([4, floor + 1, -8], [10, floor + 4, -8], Block.Stone)
      scene.fill([-6, floor + 1, 0], [-6, floor + 3, 0], Block.Log)
      scene.fill([-3, floor + 1, -4], [-3, floor + 3, -4], Block.Log)
      scene.fill([-6, floor + 4, -4], [-3, floor + 4, 0], Block.Boards)
    },
  }
})
