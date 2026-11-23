import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.salzpfanne, 'Salzglanzquader', '#c6b5a0', {
  category: 'masonry', pattern: 'polished', output: 4, ingredients: [[Block.SaltCrust, 3], [Block.Silt, 1]],
})
