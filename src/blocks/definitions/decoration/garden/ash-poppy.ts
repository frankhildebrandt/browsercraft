import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.AshPoppy, 'Mohn aus Maras Saum', '#cd403d', {
  category: 'garden', pattern: 'ashPoppies', solid: false, rootsOnPlanter: true, harvestByHand: true,
  build: false, drop: Block.PoppySeedPacket,
  shape: [[[.06, 0, .485], [.94, .94, .515]], [[.485, 0, .06], [.515, .94, .94]]],
})
