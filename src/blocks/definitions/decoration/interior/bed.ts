import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'
import type { BlockType } from '../../../block-type'
import type { BoxParts } from '../../../block-geometry'

const mattress: BoxParts = [[[.12, 0, .12], [.88, .24, .88]], [[0, .24, 0], [1, .5, 1]]]

class Bed extends DecorativeBlock {
  override get stateCount() { return 8 }
  override placementState(facing: number) { return this.id + (4 - facing) % 4 }
  override stateAt(offset: number): BlockType {
    if (!offset) return this
    if (offset < 4) return this.secondaryState(offset)
    return this.secondaryState(offset, {}, { render: 'furniture', box: [[0, 0, 0], [1, .65, 1]],
      parts: [...mattress, [[.12, .5, .12], [.88, .65, .88]]] })
  }
}

export default new Bed(Block.Bed, 'Bett', '#89446e', {
  category: 'interior', pattern: 'rug', top: 'weave', harvestByHand: true, rest: { kind: 'bed', height: .5 },
  shape: mattress,
  ingredients: [[Block.Boards, 2], [Block.CanvasLinen, 1]],
})
