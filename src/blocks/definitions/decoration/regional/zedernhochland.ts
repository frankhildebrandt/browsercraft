import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.zedernhochland, 'Zedernkassetten', '#7e6c59', {
  category: 'wood', pattern: 'panel', fuel: true, output: 4, ingredients: [[Block.CedarBoards, 3], [Block.BlueSlate, 1]],
})
