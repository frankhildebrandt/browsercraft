import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.TravertineTile, 'Travertinplatten', '#c7a684', {
  category: 'stone', pattern: 'tiles', output: 4, ingredients: [[Block.Travertine, 4]],
})
