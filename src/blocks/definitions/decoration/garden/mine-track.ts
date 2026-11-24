import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.MineTrack, 'Verlassene Stollenschiene', '#957766', {
  category: 'garden', pattern: 'stormRivets', solid: false,
  shape: [
    [[.19, .06, 0], [.26, .12, 1]],
    [[.74, .06, 0], [.81, .12, 1]],
    [[.08, 0, .13], [.92, .065, .26]],
    [[.08, 0, .62], [.92, .065, .75]],
  ],
})
