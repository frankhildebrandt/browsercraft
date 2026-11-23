import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.nordwerk, 'Eisnietquader', '#7798a8', {
  category: 'masonry', pattern: 'stormRivets', output: 4, ingredients: [[Block.RimeShale, 3], [Block.Granite, 1]],
})
