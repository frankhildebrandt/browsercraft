import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.MourningBell, 'Grabglocke', '#689188', {
  category: 'ornaments', pattern: 'metal',
  shape: [
    [[.43, 0, .43], [.57, .17, .57]],
    [[.12, .13, .12], [.88, .24, .88]],
    [[.24, .24, .24], [.76, .57, .76]],
    [[.31, .57, .31], [.69, .78, .69]],
    [[.44, .78, .44], [.56, 1, .56]],
  ],
})
