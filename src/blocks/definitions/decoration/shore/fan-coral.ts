import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.FanCoral, 'Fächerkoralle', '#be5d70', {
  category: 'shore', pattern: 'coral', solid: false, aquatic: true,
  shape: [
    [[.40, 0, .38], [.60, .33, .62]],
    [[.22, .33, .40], [.78, .53, .60]],
    [[.08, .53, .42], [.36, .76, .58]],
    [[.39, .53, .43], [.61, .83, .57]],
    [[.64, .53, .42], [.92, .72, .58]],
  ],
})
