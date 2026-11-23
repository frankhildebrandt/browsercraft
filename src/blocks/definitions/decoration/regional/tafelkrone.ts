import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.tafelkrone, 'Rotschichtmauer', '#a47762', {
  category: 'masonry', pattern: 'ashlar', output: 4, ingredients: [[Block.RedSand, 3], [Block.Sandstone, 1]],
})
