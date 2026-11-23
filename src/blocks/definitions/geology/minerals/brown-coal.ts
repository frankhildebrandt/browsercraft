import { Block } from '../../../../world/block-ids'
import { GeologicalBlock } from '../../../families/geological-block'

export default new GeologicalBlock(Block.BrownCoal, 'Braunkohleflöz', '#6b4435', 'ore',
  { hardness: .83, drop: Block.Coal })
