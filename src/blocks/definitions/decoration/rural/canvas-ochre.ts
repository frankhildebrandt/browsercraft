import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.CanvasOchre, 'Ockerfarbenes Zelttuch', '#b48253', {
  category: 'rural', pattern: 'canvas', fuel: true, output: 3,
  ingredients: [[Block.CanvasLinen, 3], [Block.AmberClay, 1]],
})
