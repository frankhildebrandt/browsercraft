import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.LimestoneAshlar, 'Kalksteinquader', '#d7c9a8', {
  category: 'stone', pattern: 'ashlar', output: 4, ingredients: [[Block.Limestone, 4]],
})
