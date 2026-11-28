import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.AmethystVault, 'Amethystgewölbe', '#6e6184', {
  category: 'masonry', pattern: 'amethystVault', output: 4,
  ingredients: [[Block.CryptMasonry, 4], [Item.Crystal, 1]],
})
