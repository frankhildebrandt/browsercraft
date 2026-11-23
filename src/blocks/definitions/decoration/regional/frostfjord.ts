import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.frostfjord, 'Gletscheruferband', '#7da7bc', {
  category: 'ornaments', pattern: 'fjordKnot', output: 4, ingredients: [[Block.Quartz, 3], [Block.BlueSlate, 1]],
})
