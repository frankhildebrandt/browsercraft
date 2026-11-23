import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.suedsee, 'Lagunenkeramik', '#68a9a3', {
  category: 'ceramic', pattern: 'shell', output: 4, ingredients: [[Block.CoralSand, 3], [Block.Coral, 1]],
})
