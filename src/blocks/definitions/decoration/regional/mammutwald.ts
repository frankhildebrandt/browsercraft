import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.mammutwald, 'Rotholz-Kassette', '#885542', {
  category: 'wood', pattern: 'panel', fuel: true, output: 4, ingredients: [[Block.RedwoodBoards, 3], [Block.RedwoodLog, 1]],
})
