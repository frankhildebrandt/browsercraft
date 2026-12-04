import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.LifeboatPlanking, 'Weiße Klinkerplanken', '#edeae0', {
  category: 'wood', pattern: 'boards', fuel: true, output: 4, ingredients: [[Block.Boards, 4], [Block.Chalk, 1]],
})
