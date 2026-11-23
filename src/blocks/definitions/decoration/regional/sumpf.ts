import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.sumpf, 'Riedgeflecht', '#7c8757', {
  category: 'rural', pattern: 'weave', output: 4, ingredients: [[Block.Reeds, 3], [Block.Boards, 1]],
})
