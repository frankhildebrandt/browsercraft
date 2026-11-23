import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.SlagBrick, 'Schlackenziegel', '#4c3439', {
  category: 'masonry', pattern: 'brick', output: 4, ingredients: [[Block.ScarRock, 3], [Block.GlassScree, 1]],
})
