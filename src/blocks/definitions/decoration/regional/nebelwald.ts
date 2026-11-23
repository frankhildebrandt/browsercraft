import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.nebelwald, 'Tauperlenfliese', '#628a82', {
  category: 'ceramic', pattern: 'glaze', output: 4, ingredients: [[Block.Serpentine, 3], [Block.Moss, 1]],
})
