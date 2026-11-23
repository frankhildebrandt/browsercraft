import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.wurzelwildnis, 'Wurzelfaserdiele', '#666c42', {
  category: 'wood', pattern: 'rootBraid', fuel: true, output: 4, ingredients: [[Block.RedwoodBoards, 3], [Block.RootLoam, 1]],
})
