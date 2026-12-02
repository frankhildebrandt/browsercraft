import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.WeatheredBarnBoards, 'Verwitterter Leistenschirm', '#897052', {
  category: 'wood', pattern: 'barnBoards', fuel: true, output: 4, ingredients: [[Block.Driftwood, 3]],
})
