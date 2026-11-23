import { Block } from '../src/world/block-ids'
import { WATERLINE } from '../src/world/ocean'
import { WATER_STRENGTH, waterStrength } from '../src/world/water-level'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const ticks = parameters.integer('ticks', 90, 60, 600)
  const floor = WATERLINE - 2
  const rim = floor + 12
  const lake = rim - 2
  return {
    chunks: { x: [-1, 0], z: [0, 0] },
    expected: { volumenErhalten: true, wasserTransferiert: true },
    build(scene) {
      scene.fill([-14, floor, 3], [14, rim, 12], Block.Stone)
      scene.fill([-13, floor + 1, 4], [-1, rim, 11], Block.Air)
      scene.fill([1, floor + 1, 4], [13, rim, 11], Block.Air)
      scene.fill([-13, floor + 1, 4], [-1, lake, 11], Block.Water)
      scene.fill([1, floor + 1, 4], [13, floor + 2, 11], Block.Water)
      const initial = 13 * 8 * (lake - floor + 2) * WATER_STRENGTH
      scene.advance(60)
      scene.fill([0, floor + 1, 5], [0, floor + 6, 10], Block.Air)
      scene.advance(ticks)
      let volume = 0, received = 0
      for (let y = floor + 1; y <= rim; y++) for (let z = 4; z <= 11; z++) for (let x = -13; x <= 13; x++) {
        const water = waterStrength(scene.world.voxelAt(x, y, z))
        volume += water
        if (x > 0) received += water
      }
      return { volumenErhalten: volume === initial, wasserTransferiert: received > 13 * 8 * 2 * WATER_STRENGTH,
        transferInBloecken: received / WATER_STRENGTH - 13 * 8 * 2 }
    },
    views: [
      { name: 'becken', eye: [-15.5, rim + 4, 14], target: [0, lake, 7.5], weather: 'clear', time: 102 },
      { name: 'oberflaeche', eye: [-12, lake + 2.8, 7.5], target: [-1, lake + .7, 7.5], weather: 'clear', time: 102 },
    ],
  }
})
