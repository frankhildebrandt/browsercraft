import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.SignalBall, 'Rot-weißer Signalball', '#bc442f', {
  category: 'shore', pattern: 'buoyStripe', build: false, drop: Block.RopeCoil,
  shape: [
    [[.45, .04, .45], [.55, .96, .55]], [[.25, .16, .25], [.75, .83, .75]],
    [[.13, .30, .19], [.87, .70, .81]], [[.19, .30, .13], [.81, .70, .87]],
  ],
})
