import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.BasaltColumn, 'Basaltsäule', '#575361', {
  category: 'stone', pattern: 'pillar', top: 'polished', shape: 'column', output: 4,
  ingredients: [[Block.Basalt, 4]],
})
