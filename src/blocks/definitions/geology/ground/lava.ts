import { Block } from '../../../../world/block-ids'
import { flowingLava, LAVA_STRENGTH } from '../../../../world/lava-level'
import { BlockType } from '../../../block-type'
import { GeologicalBlock } from '../../../families/geological-block'

class LavaBlock extends GeologicalBlock {
  constructor() { super(Block.Lava, 'Lava', '#ff651e', 'lava', { occludes: false }) }

  get stateCount() { return LAVA_STRENGTH + 1 }

  stateAt(offset: number): BlockType {
    return offset === 0 ? this : new BlockType(flowingLava(offset), this.name, this.color, this.hardness,
      this.optionsWith({ build: false, creative: false }))
  }
}

export default new LavaBlock()
