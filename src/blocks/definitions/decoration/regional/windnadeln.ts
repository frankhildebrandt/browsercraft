import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.windnadeln, 'Sandstein-Windfries', '#c1a477', {
  category: 'ornaments', pattern: 'limestoneRib', output: 4, ingredients: [[Block.Sandstone, 3], [Block.Travertine, 1]],
})
