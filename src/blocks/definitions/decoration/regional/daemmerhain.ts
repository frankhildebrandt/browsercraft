import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.daemmerhain, 'Dämmerglas-Mosaik', '#946e9c', {
  category: 'ceramic', pattern: 'glaze', output: 4, ingredients: [[Block.VioletTuff, 3], [Block.RootLoam, 1]],
})
