import { Block } from '../src/world/block-ids'
import type { Vec3 } from '../src/world/grid'
import { leafLitter, seedForLeaves } from '../src/world/tree-seeds'
import { FLAT_FLOOR_Y } from '../tools/scenes/scene-world'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(() => {
  const floor = FLAT_FLOOR_Y + 1
  const palm = seedForLeaves(Block.PalmLeaves, 'suedsee')!
  const cell: Vec3 = [-1, floor, 0]
  return {
    chunks: { x: [-1, 1], z: [-1, 1] },
    expected: { blattSprites: 15, samenGefunden: true, jungerSetzling: true },
    build(scene) {
      const cells: Vec3[] = []
      for (let x = 0; x < 5; x++) for (let z = -1; z <= 1; z++) {
        scene.write(x, floor + 3, z, Block.PalmLeaves)
        cells.push([x, floor, z])
      }
      scene.write(...cell, palm.id)
      scene.advance(780)
      const drops = cells.map(cell => leafLitter.get(scene.world.read(...cell)))
      return { blattSprites: drops.filter(Boolean).length, samenGefunden: drops.some(drop => drop?.seeds),
        jungerSetzling: scene.world.read(...cell) === palm.id + 1 }
    },
    views: [{ name: 'laub-und-setzling', eye: [-2.6, floor + 1.65, 3.5], target: [1.5, floor + .13, .05], weather: 'clear' }],
  }
})
