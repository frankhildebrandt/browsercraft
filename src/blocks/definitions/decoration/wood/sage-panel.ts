import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.SagePanel, 'Salbeigrünes Täfer', '#809879', {
  category: 'wood', pattern: 'paintedPanel', fuel: true, output: 4, ingredients: [[Block.LarchBoards, 4], [Block.Serpentine, 1]],
})
