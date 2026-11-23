import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.steppe, 'Ockerbandziegel', '#ac6946', {
  category: 'ceramic', pattern: 'wovenSteppe', output: 4, ingredients: [[Block.RedClay, 3], [Block.Sandstone, 1]],
})
