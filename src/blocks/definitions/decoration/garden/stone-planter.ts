import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.StonePlanter, 'Steinerner Pflanzkübel', '#a5a7a0', {
  category: 'garden', pattern: 'planter', top: 'soil', shape: 'planter', output: 1,
  ingredients: [[Block.Stone, 3], [Block.Earth, 1]],
})
