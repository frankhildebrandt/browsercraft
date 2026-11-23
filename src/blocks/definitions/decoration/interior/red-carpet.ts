import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'
import type { BoxParts } from '../../../block-geometry'

export const carpetShape: BoxParts = [[[0, 0, 0], [1, .036, 1]]]

export default new DecorativeBlock(Block.RedCarpet, 'Roter Rautenteppich', '#943f49', {
  category: 'interior', pattern: 'rug', shape: carpetShape, solid: false, fuel: true, output: 3,
  ingredients: [[Block.Leaves, 2], [Block.RedClay, 1]],
})
