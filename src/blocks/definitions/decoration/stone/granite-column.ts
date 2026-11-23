import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.GraniteColumn, 'Granitsäule', '#a09395', {
  category: 'stone', pattern: 'pillar', top: 'polished', shape: 'column', output: 4,
  ingredients: [[Block.Granite, 4]],
})
