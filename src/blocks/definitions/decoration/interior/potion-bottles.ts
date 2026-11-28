import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'
import type { Box } from '../../../geometry'

/** A squat vial, a tall flask and a small phial share one shelf cell. */
function bottle(x: number, z: number, width: number, height: number): [Box, Box, Box] {
  const neck = width * .42
  return [
    [[x - width, 0, z - width], [x + width, height * .65, z + width]],
    [[x - neck, height * .65, z - neck], [x + neck, height * .93, z + neck]],
    [[x - neck * 1.3, height * .93, z - neck * 1.3], [x + neck * 1.3, height, z + neck * 1.3]],
  ]
}

export default new DecorativeBlock(Block.PotionBottles, 'Alchemistenfläschchen', '#389b99', {
  category: 'interior', pattern: 'glaze', harvestByHand: true,
  shape: [...bottle(.23, .46, .17, .52), ...bottle(.59, .66, .16, .78), ...bottle(.78, .28, .12, .42)],
  ingredients: [[Item.Glass, 2]],
})
