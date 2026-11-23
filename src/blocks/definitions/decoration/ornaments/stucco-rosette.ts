import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.StuccoRosette, 'Stuckrosette', '#ecdfc3', {
  category: 'ornaments', pattern: 'rosette', shape: [[[.06, .06, .06], [.94, .94, .94]]],
  output: 2, ingredients: [[Block.PlasterMolding, 1]],
})
