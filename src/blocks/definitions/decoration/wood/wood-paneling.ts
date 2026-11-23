import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.WoodPaneling, 'Kassettentäfelung', '#a5774f', {
  category: 'wood', pattern: 'panel', fuel: true, output: 4, ingredients: [[Block.Boards, 4]],
})
