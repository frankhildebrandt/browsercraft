import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.CopperGrille, 'Kupfergitter', '#a07751', {
  category: 'metal', pattern: 'lattice', output: 4,
  ingredients: [[Item.CopperIngot, 1], [Block.Stone, 2]],
})
