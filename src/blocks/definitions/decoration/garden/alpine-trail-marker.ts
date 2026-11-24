import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.AlpineTrailMarker, 'Alpine Wegmarke', '#c8ab81', {
  category: 'garden', pattern: 'signal', ingredients: [[Block.Granite, 2], [Block.Terracotta, 1]],
  shape: [
    [[.18, 0, .17], [.82, .23, .83]],
    [[.28, .23, .29], [.74, .45, .72]],
    [[.08, .45, .35], [.92, .82, .65]],
  ],
})
