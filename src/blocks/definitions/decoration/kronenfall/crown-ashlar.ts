import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.CrownAshlar, 'Kronenquader', '#a2a9a3', {
  category: 'masonry', pattern: 'ashlar', output: 4, ingredients: [[Block.CrownLimestone, 3], [Block.CrownMarl, 1]],
})
