import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.CryptMasonry, 'Kryptenmauerwerk', '#4d485a', {
  category: 'masonry', pattern: 'ashlar', output: 4,
  ingredients: [[Block.GraveShale, 3], [Block.PaleScree, 1]],
})
