import { Block, Item } from '../../../../world/block-ids'
import { GeologicalBlock } from '../../../families/geological-block'

export default new GeologicalBlock(Block.RubyOre, 'Rubindruse', '#db475e', 'gem', {
  gem: [Item.Ruby, 'Rubin'],
})
