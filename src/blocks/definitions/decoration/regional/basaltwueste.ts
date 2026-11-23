import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.basaltwueste, 'Säulenbasaltgesims', '#505364', {
  category: 'masonry', pattern: 'limestoneRib', output: 4, ingredients: [[Block.Basalt, 3], [Block.Obsidian, 1]],
})
