import { Block, Item } from '../../../../world/block-ids'
import { GeologicalBlock } from '../../../families/geological-block'

export default new GeologicalBlock(Block.GarnetOre, 'Granatdruse', '#b65a61', 'gem', {
  gem: [Item.Garnet, 'Granat'],
})
