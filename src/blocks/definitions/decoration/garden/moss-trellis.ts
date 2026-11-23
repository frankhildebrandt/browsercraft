import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.MossTrellis, 'Bemoostes Rankgitter', '#6e7850', {
  category: 'garden', pattern: 'lattice', fuel: true, output: 4,
  ingredients: [[Item.Rod, 4], [Block.Leaves, 1]],
})
