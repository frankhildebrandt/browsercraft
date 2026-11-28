import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.BluffTrail, 'Festgetretener Kieselpfad', '#999387', {
  category: 'garden', pattern: 'trailStones', output: 4,
  ingredients: [[Block.Earth, 2], [Block.Stone, 2]],
})
