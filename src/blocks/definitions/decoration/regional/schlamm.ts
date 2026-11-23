import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.schlamm, 'Schlickziegel', '#8d5c50', {
  category: 'masonry', pattern: 'brick', output: 4, ingredients: [[Block.Silt, 3], [Block.RedClay, 1]],
})
