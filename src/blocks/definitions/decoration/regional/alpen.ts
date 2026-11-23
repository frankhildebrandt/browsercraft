import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.alpen, 'Gneisfries', '#87838b', {
  category: 'ornaments', pattern: 'relief', output: 4, ingredients: [[Block.Granite, 3], [Block.Quartz, 1]],
})
