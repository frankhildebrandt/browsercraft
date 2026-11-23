import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.mediterran, 'Olivenzweigfries', '#aba570', {
  category: 'ornaments', pattern: 'rootBraid', output: 4, ingredients: [[Block.Limestone, 3], [Block.OliveLeaves, 1]],
})
