import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.Driftwood, 'Salzgebleichte Planken', '#96846e', {
  category: 'wood', pattern: 'boards', fuel: true, output: 3,
  ingredients: [[Block.Boards, 3], [Block.Sand, 1]],
})
