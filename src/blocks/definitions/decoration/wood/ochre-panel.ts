import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.OchrePanel, 'Ockerfarbenes Täfer', '#d2a35c', {
  category: 'wood', pattern: 'paintedPanel', fuel: true, output: 4, ingredients: [[Block.LarchBoards, 4], [Block.AmberClay, 1]],
})
