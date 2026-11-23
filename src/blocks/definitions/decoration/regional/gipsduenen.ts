import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.gipsduenen, 'Gipssegel-Relief', '#ded5bd', {
  category: 'ornaments', pattern: 'relief', output: 4, ingredients: [[Block.Gypsum, 3], [Block.WhiteSand, 1]],
})
