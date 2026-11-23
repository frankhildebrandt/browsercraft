import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.winterlande, 'Schneestaubquader', '#9eaebd', {
  category: 'masonry', pattern: 'rimeveins', output: 4, ingredients: [[Block.Snow, 3], [Block.Granite, 1]],
})
