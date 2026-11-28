import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.MortuarySilk, 'Olivgrüner Trauerbrokat', '#667742', {
  category: 'rural', pattern: 'mourningSilk', fuel: true, ingredients: [[Block.CanvasLinen, 2], [Block.Moss, 1]],
})
