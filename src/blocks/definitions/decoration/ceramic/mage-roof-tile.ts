import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.MageRoofTile, 'Amethystglasierter Dachziegel', '#8845ac', {
  category: 'ceramic', pattern: 'roof', output: 4,
  ingredients: [[Block.Terracotta, 3], [Block.Amethyst, 1]],
})
