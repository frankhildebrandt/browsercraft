import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.BambooSlats, 'Bambuslamellen', '#a89d58', {
  category: 'wood', pattern: 'boards', fuel: true, output: 4, ingredients: [[Block.Bamboo, 3]],
})
