import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.SandstoneCarving, 'Sandsteinrelief', '#d5a071', {
  category: 'stone', pattern: 'relief', output: 2, ingredients: [[Block.Sandstone, 2]],
})
