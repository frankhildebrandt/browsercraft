import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.aschelande, 'Bimssplitterklinker', '#746b66', {
  category: 'masonry', pattern: 'terrazzo', output: 4, ingredients: [[Block.Pumice, 3], [Block.Tuff, 1]],
})
