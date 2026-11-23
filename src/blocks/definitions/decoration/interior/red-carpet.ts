import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.RedCarpet, 'Roter Rautenteppich', '#943f49', {
  category: 'interior', pattern: 'rug', shape: 'carpet', fuel: true, output: 3,
  ingredients: [[Block.Leaves, 2], [Block.RedClay, 1]],
})
