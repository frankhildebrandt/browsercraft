import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'
import type { BoxParts } from '../../../block-geometry'

const borderShape: BoxParts = [[[0, 0, .09], [1, .33, .91]]]

export default new DecorativeBlock(Block.BasaltEdging, 'Basalt-Beeteinfassung', '#565159', {
  category: 'garden', pattern: 'ashlar', top: 'polished', shape: borderShape, output: 4,
  ingredients: [[Block.Basalt, 2]],
})
