import { Block, Item } from '../../../world/block-ids'
import { BlockType } from '../../block-type'

export default new BlockType(Block.Ore, 'Leuchterz', '#68aa9f', 1.25, {
  drop: Item.Crystal, tier: 2, textures: 'Ore',
})
