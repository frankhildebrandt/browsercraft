import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.MarbleTiles, 'Marmorfliesen', '#e2ded3', {
  category: 'stone', pattern: 'tiles', output: 4, ingredients: [[Block.Marble, 4]],
})
