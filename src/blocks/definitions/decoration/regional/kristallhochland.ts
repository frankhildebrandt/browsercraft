import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.kristallhochland, 'Kristallintarsie', '#8e80b0', {
  category: 'ornaments', pattern: 'mosaic', output: 4, ingredients: [[Block.Quartz, 3], [Block.Granite, 1]],
})
