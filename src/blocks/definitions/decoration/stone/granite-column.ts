import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'
import type { BoxParts } from '../../../block-geometry'

export const columnShape: BoxParts = [[[.20, 0, .20], [.80, 1, .80]]]

export default new DecorativeBlock(Block.GraniteColumn, 'Granitsäule', '#a09395', {
  category: 'stone', pattern: 'pillar', top: 'polished', shape: columnShape, output: 4,
  ingredients: [[Block.Granite, 4]],
})
