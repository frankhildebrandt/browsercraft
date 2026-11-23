import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'
import { columnShape } from './granite-column'

export default new DecorativeBlock(Block.BasaltColumn, 'Basaltsäule', '#575361', {
  category: 'stone', pattern: 'pillar', top: 'polished', shape: columnShape, output: 4,
  ingredients: [[Block.Basalt, 4]],
})
