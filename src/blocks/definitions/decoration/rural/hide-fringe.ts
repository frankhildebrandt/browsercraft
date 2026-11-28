import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.HideFringe, 'Rautenborte aus Leder', '#e1c89c', {
  category: 'rural', pattern: 'paintedHem', fuel: true, output: 3,
  ingredients: [[Block.Rawhide, 2], [Block.TealHide, 1]],
})
