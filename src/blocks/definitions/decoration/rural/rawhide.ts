import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.Rawhide, 'Naturfarbene Zelthaut', '#c7a574', {
  category: 'rural', pattern: 'lacedHide', fuel: true, output: 3,
  ingredients: [[Block.CanvasLinen, 2], [Block.RopeCoil, 1]],
})
