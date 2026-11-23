import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.leuchtmoor, 'Moorlichtbordüre', '#577951', {
  category: 'garden', pattern: 'mossStone', output: 4, ingredients: [[Block.Peat, 3], [Block.Moss, 1]],
})
