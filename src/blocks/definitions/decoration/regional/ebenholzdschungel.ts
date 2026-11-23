import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.ebenholzdschungel, 'Ebenholz-Lianenfries', '#62674d', {
  category: 'wood', pattern: 'rootBraid', fuel: true, output: 4, ingredients: [[Block.EbonyBoards, 3], [Block.EbonyLeaves, 1]],
})
