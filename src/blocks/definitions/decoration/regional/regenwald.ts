import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.regenwald, 'Farnreliefziegel', '#608759', {
  category: 'ornaments', pattern: 'mossStone', output: 4, ingredients: [[Block.JungleSoil, 3], [Block.Bamboo, 1]],
})
