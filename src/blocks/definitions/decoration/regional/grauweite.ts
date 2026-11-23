import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.grauweite, 'Windkalk-Fossilienfries', '#bba98a', {
  category: 'ornaments', pattern: 'limestoneRib', output: 4, ingredients: [[Block.WindLimestone, 3], [Block.ShellGravel, 1]],
})
