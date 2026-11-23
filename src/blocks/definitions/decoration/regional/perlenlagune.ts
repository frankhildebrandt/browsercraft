import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.perlenlagune, 'Perlmuttstein', '#a5b8bc', {
  category: 'shore', pattern: 'shell', output: 4, ingredients: [[Block.CoralSand, 3], [Block.Travertine, 1]],
})
