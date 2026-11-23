import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.KnotworkStone, 'Flechtbandstein', '#9c8b63', {
  category: 'ornaments', pattern: 'fjordKnot', output: 2, ingredients: [[Block.FjordStonework, 2], [Block.BrownCoal, 1]],
})
