import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.ClayRoofTile, 'Terrakotta-Dachziegel', '#b2664b', {
  category: 'ceramic', pattern: 'roof', output: 4,
  ingredients: [[Block.Terracotta, 3], [Block.RedClay, 1]],
})
