import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.MarbleFrieze, 'Marmorfries', '#e2d6c8', {
  category: 'stone', pattern: 'rosette', output: 4, ingredients: [[Block.Marble, 4]],
})
