import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.FlemishBrick, 'Roter Ziegelverband', '#a25645', {
  category: 'masonry', pattern: 'ashlar', output: 4, ingredients: [[Block.Brick, 4]],
})
