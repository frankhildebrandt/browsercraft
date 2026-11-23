import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.nadelwald, 'Nadelwaldschindel', '#74604f', {
  category: 'wood', pattern: 'boards', fuel: true, output: 4, ingredients: [[Block.CedarBoards, 3], [Block.PineDuff, 1]],
})
