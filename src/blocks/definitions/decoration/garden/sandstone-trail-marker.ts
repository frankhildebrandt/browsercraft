import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.SandstoneTrailMarker, 'Sandstein-Wegstele', '#d6a979', {
  category: 'garden', pattern: 'riftChisel', ingredients: [[Block.SandstoneAshlar, 2], [Block.Terracotta, 1]],
  shape: [
    [[.22, 0, .23], [.78, .15, .77]],
    [[.32, .15, .32], [.68, .87, .68]],
    [[.21, .72, .31], [.79, .93, .69]],
  ],
})
