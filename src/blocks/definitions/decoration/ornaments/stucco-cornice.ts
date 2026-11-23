import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.StuccoCornice, 'Stuckgesims', '#e4d6b6', {
  category: 'ornaments', pattern: 'ashlar', shape: [
    [[.13, .46, .13], [.87, .62, .87]], [[.07, .62, .07], [.93, .79, .93]], [[0, .79, 0], [1, 1, 1]],
  ], output: 4, ingredients: [[Block.PlasterMolding, 2]],
})
