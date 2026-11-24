import { Block } from '../../../world/block-ids'
import { BlockType } from '../../block-type'

/** Keep a fallen log's cut ends on its horizontal axis. */
class Deadwood extends BlockType {
  constructor() {
    super(Block.Deadwood, 'Liegendes Totholz', '#806047', .62, {
      preferredTool: 'axe', burnTicks: 23, textures: { side: 'Bark', z: 'Rings' },
    })
  }

  override get stateCount() { return 2 }
  override placementState(facing: number) { return this.id + facing % 2 }

  override stateAt(offset: number): BlockType {
    return offset === 0 ? this : this.secondaryState(offset, { textures: { side: 'Bark', x: 'Rings' } })
  }
}

export default new Deadwood()
