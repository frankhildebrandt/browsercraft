import { Block } from '../../../../world/block-ids'
import type { BoxParts } from '../../../block-geometry'
import type { BlockType } from '../../../block-type'
import { DecorativeBlock } from '../../../families/decorative-block'
import { enclosingBox, type Box } from '../../../geometry'

/** One ninth of the lichen-covered disk, with a central boss resting on the timber foot. */
function stoneSlice(index: number): BoxParts {
  const dx = index % 3 - 1, dz = Math.floor(index / 3) - 1
  const parts: Box[] = []
  for (let band = 0; band < 4; band++) {
    const z = dz - .5 + (band + .5) / 4
    const radius = Math.sqrt(Math.max(0, 1.41 ** 2 - z * z))
    const left = Math.max(0, .5 - dx - radius), right = Math.min(1, .5 - dx + radius)
    if (right > left) parts.push([[left, .58, band / 4], [right, 1, (band + 1) / 4]])
  }
  if (!dx && !dz) parts.push([[.12, 0, .12], [.88, .58, .88]])
  return parts as [Box, ...Box[]]
}

class StaddleStone extends DecorativeBlock {
  constructor() {
    super(Block.StaddleStone, 'Mäuseplatte aus Flechtengranit', '#ada999', {
      category: 'stone', pattern: 'mossStone', shape: stoneSlice(0), build: false, drop: Block.Granite,
    })
  }
  override get stateCount() { return 9 }
  override stateAt(offset: number): BlockType {
    if (!offset) return this
    const parts = stoneSlice(offset)
    return this.secondaryState(offset, {}, { render: 'furniture', parts, box: enclosingBox(parts) })
  }
}

export default new StaddleStone()
