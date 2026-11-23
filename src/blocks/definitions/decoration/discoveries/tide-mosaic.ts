import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.TideMosaic, 'Flutmosaik', '#3e9e93', {
  category: 'ceramic', pattern: 'tideInlay', output: 4, ingredients: [[Block.TideLimestone, 3], [Item.BrinePearl, 1]],
})
