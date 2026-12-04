import { Block } from '../../../../world/block-ids'
import { FacingFurniture } from '../../../families/facing-furniture'

export default new FacingFurniture(Block.DeckChair, 'Deckstuhl', '#b88a52', {
  category: 'interior', pattern: 'boards', fuel: true, rest: { kind: 'seat', height: .3, yaw: 0 },
  shape: [[[.16, .2, .04], [.84, .3, .66]], [[.16, .3, .62], [.84, .86, .78]], [[.16, 0, .08], [.26, .2, .18]],
    [[.74, 0, .08], [.84, .2, .18]], [[.16, 0, .66], [.26, .5, .78]], [[.74, 0, .66], [.84, .5, .78]]],
  ingredients: [[Block.Boards, 2], [Block.CanvasLinen, 1]],
})
