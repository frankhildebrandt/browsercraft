import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.hafermark, 'Hafermark-Zierlehm', '#ab8454', {
  category: 'rural', pattern: 'wovenSteppe', output: 4, ingredients: [[Block.ClayRoofTile, 3], [Block.Limestone, 1]],
})
