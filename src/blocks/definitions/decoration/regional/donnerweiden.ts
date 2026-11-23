import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.donnerweiden, 'Wetterzeichenstein', '#799289', {
  category: 'ornaments', pattern: 'compass', output: 4, ingredients: [[Block.HeatherTurf, 3], [Block.Limestone, 1]],
})
