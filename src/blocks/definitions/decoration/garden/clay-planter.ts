import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'
import { planterShape } from './stone-planter'

export default new DecorativeBlock(Block.ClayPlanter, 'Terrakottapflanzkübel', '#b7674a', {
  category: 'garden', pattern: 'planter', top: 'soil', shape: planterShape, output: 1,
  ingredients: [[Block.Terracotta, 3], [Block.Earth, 1]],
})
