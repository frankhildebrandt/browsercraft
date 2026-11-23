import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.CeramicJug, 'Glasierter Keramikkrug', '#477e8e', {
  category: 'interior', pattern: 'glaze', top: 'rosette', harvestByHand: true,
  shape: [[[.29, 0, .29], [.71, .16, .71]], [[.22, .16, .22], [.78, .63, .78]],
    [[.33, .63, .33], [.67, .82, .67]], [[.29, .82, .29], [.71, .91, .71]]],
  ingredients: [[Block.GlazedTerracotta, 1]],
})
