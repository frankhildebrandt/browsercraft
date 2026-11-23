import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.ShelfFungus, 'Waldporling', '#c27240', {
  category: 'garden', pattern: 'fungus', solid: false,
  shape: [
    [[.43, 0, .41], [.58, .48, .59]],
    [[.15, .28, .25], [.39, .35, .55]],
    [[.30, .19, .36], [.44, .28, .50]],
    [[.24, .48, .21], [.83, .59, .79]],
    [[.33, .59, .30], [.74, .64, .72]],
  ],
})
