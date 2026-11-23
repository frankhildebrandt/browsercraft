import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.wueste, 'Dünenarabeske', '#bc8849', {
  category: 'ornaments', pattern: 'sunCourse', output: 4, ingredients: [[Block.Sandstone, 3], [Block.RedClay, 1]],
})
