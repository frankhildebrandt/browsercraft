import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.mangroven, 'Salzholz-Rautengeflecht', '#77664a', {
  category: 'wood', pattern: 'weave', fuel: true, output: 4, ingredients: [[Block.MangroveBoards, 3], [Block.MangroveLeaves, 1]],
})
