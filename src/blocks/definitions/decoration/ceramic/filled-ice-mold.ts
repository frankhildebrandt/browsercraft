import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.FilledIceMold, 'Gefüllte Eisform', '#af704d', {
  category: 'ceramic', pattern: 'glaze', top: 'moldWater', harvestByHand: true,
  shape: [
    [[.12, 0, .12], [.88, .07, .88]], [[.08, .07, .08], [.92, .21, .92]],
    [[.04, .21, .04], [.96, .29, .96]],
  ],
  ingredients: [[Block.Terracotta, 2], [Block.CeramicJug, 1]], output: 4,
})
