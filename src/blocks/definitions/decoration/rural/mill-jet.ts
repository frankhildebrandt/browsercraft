import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.MillJet, 'Wasserstrahl unter dem Schützbrett', '#8dd8d8', {
  category: 'shore', pattern: 'moldWater', shape: [[[.03, 0, .03], [.97, .44, .97]]],
  solid: false, build: false, drop: Block.Air,
})
