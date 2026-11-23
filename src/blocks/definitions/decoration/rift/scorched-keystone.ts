import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.ScorchedKeystone, 'Brandgratrelief', '#a16443', {
  category: 'ornaments', pattern: 'riftChisel', output: 3, ingredients: [[Block.SlagBrick, 3], [Block.Sulfur, 1]],
})
