import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.sonnengeoden, 'Goldader-Rosette', '#ac908e', {
  category: 'ornaments', pattern: 'rosette', output: 4, ingredients: [[Block.Travertine, 3], [Block.VioletTuff, 1]],
})
