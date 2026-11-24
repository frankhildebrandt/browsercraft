import { Block, Item } from '../../../../world/block-ids'
import type { BoxParts } from '../../../block-geometry'
import type { BlockType } from '../../../block-type'
import { DecorativeBlock } from '../../../families/decorative-block'
import { enclosingBox, oriented, type Box } from '../../../geometry'

const top: Box = [[0, .953, .465], [1, .997, .535]]
const strands: Box[] = []
for (const at of [.025, .26, .5, .74, .975]) {
  strands.push([[at - .022, 0, .464], [at + .022, 1, .536]])
  if (at < .975) strands.push([[0, at - .022, .477], [1, at + .022, .523]])
}

/** Hang an open rope panel along either axis without obstructing movement or sunlight. */
class DryingNet extends DecorativeBlock {
  constructor() {
    super(Block.DryingNet, 'Fischernetz zum Trocknen', '#b79a64', {
      category: 'shore', pattern: 'rope', shape: [top, ...strands], solid: false, fuel: true,
      output: 2, ingredients: [[Block.RopeCoil, 2], [Item.Rod, 2]],
    })
  }

  override get stateCount() { return 2 }
  override placementState(facing: number) { return this.id + facing % 2 }

  override stateAt(offset: number): BlockType {
    if (offset === 0) return this
    const parts: BoxParts = [oriented(top, offset), ...strands.map(box => oriented(box, offset))]
    return this.secondaryState(offset, {}, { render: 'furniture', box: enclosingBox(parts), parts })
  }
}

export default new DryingNet()
