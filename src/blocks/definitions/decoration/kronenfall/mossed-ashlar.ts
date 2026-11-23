import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.MossedAshlar, 'Bemooster Kronenquader', '#858d74', {
  category: 'masonry', pattern: 'brokenCrown', output: 4, ingredients: [[Block.CrownAshlar, 3], [Block.FallowTurf, 1]],
})
