import { Block, Item } from '../../../../world/block-ids'
import { GeologicalBlock } from '../../../families/geological-block'

export default new GeologicalBlock(Block.EmeraldOre, 'Smaragdader', '#4ed69b', 'gem', {
  gem: [Item.Emerald, 'Smaragd'],
})
