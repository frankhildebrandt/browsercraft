import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.TarredTimber, 'Teerholzbohlen', '#655044', {
  category: 'wood', pattern: 'boards', top: 'panel', fuel: true, output: 4, ingredients: [[Block.LarchBoards, 4], [Block.BrownCoal, 1]],
})
