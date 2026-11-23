import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.BasaltEdging, 'Basalt-Beeteinfassung', '#565159', {
  category: 'garden', pattern: 'ashlar', top: 'polished', shape: 'border', output: 4,
  ingredients: [[Block.Basalt, 2]],
})
