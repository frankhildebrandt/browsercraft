import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.temperate, 'Feldspatpflaster', '#8b826c', {
  category: 'garden', pattern: 'courtSetts', output: 4, ingredients: [[Block.Stone, 3], [Block.Earth, 1]],
})
