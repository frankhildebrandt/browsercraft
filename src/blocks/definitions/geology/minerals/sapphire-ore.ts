import { Block, Item } from '../../../../world/block-ids'
import { GeologicalBlock } from '../../../families/geological-block'

export default new GeologicalBlock(Block.SapphireOre, 'Saphirdruse', '#557fe5', 'gem', {
  gem: [Item.Sapphire, 'Saphir'],
})
