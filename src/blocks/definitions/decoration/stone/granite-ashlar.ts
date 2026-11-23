import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.GraniteAshlar, 'Granitquader', '#9c8e8d', {
  category: 'stone', pattern: 'ashlar', output: 4, ingredients: [[Block.Granite, 4]],
})
