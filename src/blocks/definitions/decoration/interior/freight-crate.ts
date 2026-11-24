import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.FreightCrate, 'Frachtverschlag', '#947049', {
  category: 'interior', pattern: 'panel', top: 'boards', fuel: true, aquatic: true,
  shape: [[[.06, 0, .06], [.94, .86, .94]]],
})
