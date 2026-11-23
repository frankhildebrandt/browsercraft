import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.SlateAshlar, 'Dunkler Schieferquader', '#52697b', {
  category: 'masonry', pattern: 'ashlar', output: 4, ingredients: [[Block.BlueSlate, 4]],
})
