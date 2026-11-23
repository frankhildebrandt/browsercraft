import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.urban, 'Bahnhofsfliese', '#657e82', {
  category: 'ceramic', pattern: 'glaze', output: 4, ingredients: [[Block.Concrete, 3], [Block.Brick, 1]],
})
