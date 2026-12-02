import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.OchreBarnBoards, 'Ockergelber Leistenschirm', '#d39b46', {
  category: 'wood', pattern: 'barnBoards', fuel: true, output: 4, ingredients: [[Block.Boards, 4], [Block.AmberClay, 1]],
})
