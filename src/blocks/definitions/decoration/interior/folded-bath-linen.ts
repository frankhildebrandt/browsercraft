import { Block as B } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(B.FoldedBathLinen, 'Gefaltete Badetücher', '#d2c7af', {
  category: 'interior', pattern: 'canvas', harvestByHand: true,
  shape: [[[.06, 0, .13], [.94, .10, .89]], [[.12, .10, .09], [.90, .20, .84]],
    [[.09, .20, .15], [.94, .30, .88]], [[.16, .30, .13], [.87, .39, .79]]],
  ingredients: [[B.CanvasLinen, 1]],
})
