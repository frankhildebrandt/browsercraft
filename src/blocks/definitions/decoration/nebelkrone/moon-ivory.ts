import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.MoonIvory, 'Mondbein', '#d7ccbc', {
  category: 'stone', pattern: 'moonIvory', output: 4,
  ingredients: [[Block.PaleScree, 3], [Block.Witchglass, 1]],
})
