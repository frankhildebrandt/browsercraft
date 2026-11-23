import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.BlueCarpet, 'Blauer Sternenteppich', '#425986', {
  category: 'interior', pattern: 'rug', shape: 'carpet', fuel: true, output: 3,
  ingredients: [[Block.Leaves, 2], [Block.BlueSlate, 1]],
})
