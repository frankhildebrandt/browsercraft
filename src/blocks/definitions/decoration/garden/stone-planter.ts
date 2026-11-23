import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'
import type { BoxParts } from '../../../block-geometry'

export const planterShape: BoxParts = [[[.10, 0, .10], [.90, .60, .90]]]
export const plantingSurface = planterShape[0][1][1]

export default new DecorativeBlock(Block.StonePlanter, 'Steinerner Pflanzkübel', '#a5a7a0', {
  category: 'garden', pattern: 'planter', top: 'soil', shape: planterShape, plantingSurface, output: 1,
  ingredients: [[Block.Stone, 3], [Block.Earth, 1]],
})
