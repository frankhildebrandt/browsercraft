import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.BasinMosaic, 'Quellmosaik', '#5b8f85', {
  category: 'ceramic', pattern: 'springMosaic', output: 4, ingredients: [[Block.WindAshlar, 3], [Block.Quartz, 1]],
})
