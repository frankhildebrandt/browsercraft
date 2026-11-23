import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.OxidizedCopper, 'Patiniertes Kupfer', '#5b9d87', {
  category: 'metal', pattern: 'metal', output: 4,
  ingredients: [[Item.CopperIngot, 1], [Block.Stone, 2]],
})
