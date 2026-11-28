import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { solidOverlapsCell } from '../src/world/collision-shape'
import type { BlockReader } from '../src/world/grid'
import { raycast } from '../src/world/raycast'

test('adjoining diagonal hide panels share one pickable and solid roof plane in every bearing', () => {
  for (let turn = 0; turn < 4; turn++) {
    const read: BlockReader = (x, y, z) => x || z ? Block.Air :
      y === 0 ? Block.RussetHideHeel + turn : y === 1 ? Block.RussetHideToe + turn : Block.Air
    for (const [x, z] of [[.15, .32], [.83, .66], [.21, .85], [.81, .12]]) {
      const riseX = turn === 1 || turn === 2 ? 1 - x : x
      const riseZ = turn >= 2 ? 1 - z : z
      const surface = riseX + riseZ
      const y = Math.floor(surface)
      expect(raycast([x, 3, z], [0, -1, 0], read)?.distance).toBeCloseTo(3 - surface)
      const overlaps = (feet: number) => solidOverlapsCell(read(0, y, 0), [0, y, 0],
        [x - .001, feet, z - .001], [x + .001, feet + .1, z + .001], read)
      expect(overlaps(surface - .01)).toBe(true)
      expect(overlaps(surface + .01)).toBe(false)
    }
    const lowSide = turn === 0 || turn === 3 ? .05 : .95
    const lowEnd = turn < 2 ? .05 : .95
    expect(solidOverlapsCell(Block.RussetHideToe + turn, [0, 1, 0],
      [lowSide - .01, .95, lowEnd - .01], [lowSide + .01, 1.04, lowEnd + .01], read)).toBe(false)
  }
})
