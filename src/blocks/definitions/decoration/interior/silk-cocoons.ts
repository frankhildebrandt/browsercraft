import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'
import type { Box } from '../../../geometry'

/** Hang a tapered silk case by a thread from the top of its cell. */
function cocoon(x: number, z: number, y: number, radius: number): [Box, Box, Box, Box, Box] {
  const ring = (bottom: number, top: number, width: number): Box => [
    [x - width, y + bottom, z - width], [x + width, y + top, z + width],
  ]
  return [
    [[x - .025, y + .54, z - .025], [x + .025, 1, z + .025]],
    ring(.43, .56, radius * .55), ring(.17, .43, radius),
    ring(.07, .17, radius * .76), ring(0, .07, radius * .4),
  ]
}

export default new DecorativeBlock(Block.SilkCocoons, 'Seidenkokons', '#d2ba92', {
  category: 'interior', pattern: 'weave', solid: false, harvestByHand: true,
  shape: [...cocoon(.28, .40, .12, .17), ...cocoon(.71, .66, .31, .135)],
})
