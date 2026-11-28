import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.RussetHide, 'Rötelrote Zelthaut', '#bd6146', {
  category: 'rural', pattern: 'lacedHide', fuel: true, output: 3,
  ingredients: [[Block.Rawhide, 2], [Block.RedClay, 1]],
})
