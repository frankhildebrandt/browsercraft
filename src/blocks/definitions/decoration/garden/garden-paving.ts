import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.GardenPaving, 'Gartenpflaster', '#9a977d', {
  category: 'garden', pattern: 'mossStone', output: 4,
  ingredients: [[Block.Stone, 3], [Block.Earth, 1]],
})
