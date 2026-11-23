import { Block } from '../src/world/block-ids'
import { flowingLava, lavaStrength } from '../src/world/lava-level'
import { flowingWater } from '../src/world/water-level'
import { defineScene } from '../tools/scenes/scene'
import { FLAT_FLOOR_Y } from '../tools/scenes/scene-world'

export default defineScene(parameters => {
  const ticks = parameters.integer('ticks', 54, 0, 120)
  const y = FLAT_FLOOR_Y + 1
  return {
    chunks: { x: [-1, 0], z: [0, 0] },
    expected: { naturstein: true, basalt: true, obsidian: true, lavamenge: 24 },
    views: [{
      name: 'lavakanal', eye: [12, y + 10, 15.5], target: [-1, y + 2, 7.5],
      weather: 'clear', time: 160,
    }],
    build(scene) {
      scene.fill([-9, y - 1, 2], [9, y - 1, 13], Block.Basalt)
      scene.fill([-8, y, 4], [-8, y + 5, 10], Block.BasaltBricks)
      scene.fill([-8, y, 4], [-5, y, 4], Block.BasaltBricks)
      scene.fill([-8, y, 10], [-5, y, 10], Block.BasaltBricks)
      scene.fill([-8, y + 4, 6], [-6, y + 4, 8], Block.Obsidian)
      scene.fill([-6, y + 5, 6], [-6, y + 5, 8], Block.Lava)
      for (const z of [4, 7, 10]) {
        scene.fill([1, y, z - 1], [7, y, z + 1], Block.SlateAshlar)
        scene.write(2, y, z, Block.Air)
        scene.write(3, y, z, Block.Air)
      }
      scene.advance(ticks)
      scene.write(2, y, 4, Block.Lava)
      scene.write(2, y, 7, flowingLava(4))
      scene.write(2, y, 10, flowingLava(4))
      scene.write(3, y, 4, Block.Water)
      scene.write(3, y, 7, Block.Water)
      scene.world.writeFlow(3, y, 10, flowingWater(14))
      scene.advance(1)

      let volume = 0
      for (let x = -16; x < 16; x++) for (let z = 0; z < 16; z++) for (let row = y; row <= y + 5; row++) {
        volume += lavaStrength(scene.world.voxelAt(x, row, z))
      }
      return { naturstein: scene.world.baseAt(2, y, 10) === Block.Stone, basalt: scene.world.baseAt(2, y, 7) === Block.Basalt,
        obsidian: scene.world.baseAt(2, y, 4) === Block.Obsidian, lavamenge: volume }
    },
  }
})
