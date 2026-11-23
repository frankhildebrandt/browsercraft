import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.herbstwald, 'Ahornparkett mit Blattfries', '#a36c49', {
  category: 'wood', pattern: 'rootBraid', fuel: true, output: 4, ingredients: [[Block.MapleBoards, 3], [Block.MapleLeaves, 1]],
})
