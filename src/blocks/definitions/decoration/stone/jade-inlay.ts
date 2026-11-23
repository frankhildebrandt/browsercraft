import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.JadeInlay, 'Jadeornament', '#649b7d', {
  category: 'stone', pattern: 'relief', output: 4, ingredients: [[Block.Jade, 4]],
})
