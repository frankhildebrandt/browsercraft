import { Block, Item } from '../../../../world/block-ids'
import { GeologicalBlock } from '../../../families/geological-block'

export default new GeologicalBlock(Block.DiamondOre, 'Diamantader', '#77e3ef', 'gem', {
  gem: [Item.Diamond, 'Diamant'],
})
