import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.FossilRib, 'Versteinerte Rippe', '#c7ae85', {
  category: 'ornaments', pattern: 'polished', solid: true, shape: [
    [[.21, 0, .17], [.79, .22, .83]], [[.30, .18, .29], [.70, .72, .71]],
    [[.23, .70, .23], [.77, .94, .77]],
  ],
})
