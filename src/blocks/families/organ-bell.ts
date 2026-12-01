import { Block, Item } from '../../world/block-ids'
import { isBoxParts, type BoxParts } from '../block-geometry'
import type { BlockType } from '../block-type'
import { enclosingBox, type Box } from '../geometry'
import { DecorativeBlock } from './decorative-block'

export const bellTiles = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]] as const

/** Clip each lip section to its voxel so selection, lighting and collision follow the flared rim. */
function bellSection(offset: number): BoxParts {
  const turn = Math.floor(offset / bellTiles.length)
  const [tileX, tileY] = bellTiles[offset % bellTiles.length]
  const parts: Box[] = []
  for (let layer = 0; layer < 3; layer++) {
    const outer = 1.05 + layer * .22, inner = outer - .3
    for (let row = 0; row < 6; row++) {
      const y = tileY - .5 + (row + .5) / 6
      if (Math.abs(y) >= outer) continue
      const end = Math.sqrt(outer ** 2 - y ** 2)
      const hole = Math.sqrt(Math.max(0, inner ** 2 - y ** 2))
      for (const [left, right] of hole ? [[-end, -hole], [hole, end]] : [[-end, end]]) {
        const x0 = Math.max(0, left - tileX + .5), x1 = Math.min(1, right - tileX + .5)
        if (x1 <= x0) continue
        let box: Box = [[x0, row / 6, layer / 3], [x1, (row + 1) / 6, (layer + 1) / 3]]
        for (let i = 0; i < turn; i++) {
          const [[a, b, c], [d, e, f]] = box
          box = [[1 - f, b, a], [1 - c, e, d]]
        }
        parts.push(box)
      }
    }
  }
  if (!isBoxParts(parts)) throw new Error('Empty organ bell section')
  return parts
}

export class OrganBell extends DecorativeBlock {
  constructor() {
    super(Block.OrganBell, 'Messinglippe der Wellenorgel', '#cf9b63', {
      category: 'metal', pattern: 'polished', build: false, drop: Item.CopperIngot, shape: bellSection(0),
    })
  }
  override get stateCount() { return 4 * bellTiles.length }
  override stateAt(offset: number): BlockType {
    if (!offset) return this
    const parts = bellSection(offset)
    return this.secondaryState(offset, {}, { render: 'furniture', parts, box: enclosingBox(parts) })
  }
}
