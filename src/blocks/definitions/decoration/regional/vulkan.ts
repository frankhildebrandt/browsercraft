import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.vulkan, 'Glutklinker', '#7c433a', {
  category: 'masonry', pattern: 'brick', output: 4, ingredients: [[Block.Basalt, 3], [Block.Cinder, 1]],
})
