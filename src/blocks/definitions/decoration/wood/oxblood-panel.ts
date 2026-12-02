import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.OxbloodPanel, 'Ochsenrotes Täfer', '#9c493e', {
  category: 'wood', pattern: 'paintedPanel', fuel: true, output: 4, ingredients: [[Block.LarchBoards, 4], [Block.RedClay, 1]],
})
