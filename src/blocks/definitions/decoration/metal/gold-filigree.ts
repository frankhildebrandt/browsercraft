import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.GoldFiligree, 'Goldfiligran', '#be9139', {
  category: 'metal', pattern: 'rosette', output: 4,
  ingredients: [[Item.GoldIngot, 1], [Block.Stone, 2]],
})
