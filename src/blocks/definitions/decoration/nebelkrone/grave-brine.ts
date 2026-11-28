import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.GraveBrine, 'Phosphorsud', '#529226', {
  category: 'ornaments', pattern: 'graveBrine', solid: false, occludes: false, build: false,
})
