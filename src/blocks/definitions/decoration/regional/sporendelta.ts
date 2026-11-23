import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.sporendelta, 'Sporenlehmfliese', '#8b6590', {
  category: 'ceramic', pattern: 'mosaic', output: 4, ingredients: [[Block.SporeLoam, 3], [Block.VioletTuff, 1]],
})
