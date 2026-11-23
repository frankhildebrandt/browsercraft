import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.WindCloth, 'Windtuch', '#95745e', {
  category: 'rural', pattern: 'wovenSteppe', fuel: true, output: 3,
  ingredients: [[Block.CanvasLinen, 2], [Block.SteppeDust, 1]],
})
