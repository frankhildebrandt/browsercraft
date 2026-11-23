import { Block } from '../src/world/block-ids'
import { defineScene } from '../tools/scenes/scene'

/** Look across the same frozen bay before and after clearing the cave roof. */
export default defineScene(parameters => {
  const weather = parameters.choice('wetter', 'blizzard', ['blizzard', 'fog', 'clear'])
  return {
    island: { seed: 'd4d3692c-5752-4a8a-b93a-354eea5cccf7', width: 512, shape: 'tee', biome: 'frostfjord' },
    chunks: { x: [0, 6], z: [4, 10] },
    build(scene) {
      scene.fill([34, 31, 156], [36, 33, 160], Block.Air)
      scene.fill([34, 34, 156], [36, 45, 156], Block.Air)
    },
    views: [
      { name: 'unter-dach', eye: [35.2, 32.62, 157.15], target: [45, 31.9, 104], weather, time: 130 },
      { name: 'im-freien', eye: [35.2, 32.62, 156.85], target: [45, 31.9, 104], weather, time: 130 },
      { name: 'nach-wind', eye: [35.2, 32.62, 156.85], target: [45, 31.9, 104], weather, time: 130, weatherTime: 39 },
    ],
  }
})
