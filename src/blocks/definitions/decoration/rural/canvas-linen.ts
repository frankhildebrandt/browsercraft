import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.CanvasLinen, 'Helles Zelttuch', '#dac6a1', {
  category: 'rural', pattern: 'canvas', fuel: true, output: 3,
  ingredients: [[Block.WickerBlock, 2], [Item.Rod, 1]],
})
