import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.sturmwerften, 'Sturmplanke mit Nietband', '#677d8b', {
  category: 'masonry', pattern: 'stormRivets', output: 4, ingredients: [[Block.BlueSlate, 3], [Block.TideLimestone, 1]],
})
