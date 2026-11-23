import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.nebelkrone, 'Gebeinstuck', '#a5a697', {
  category: 'ornaments', pattern: 'boneCarving', output: 4, ingredients: [[Block.PaleScree, 3], [Block.GraveShale, 1]],
})
