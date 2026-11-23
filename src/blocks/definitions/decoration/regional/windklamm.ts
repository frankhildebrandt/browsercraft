import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.windklamm, 'Gneis-Flechtband', '#82978f', {
  category: 'ornaments', pattern: 'fjordKnot', output: 4, ingredients: [[Block.FjordGneiss, 3], [Block.TarredTimber, 1]],
})
