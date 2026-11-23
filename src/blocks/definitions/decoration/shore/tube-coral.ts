import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.TubeCoral, 'Röhrenkoralle', '#8c63ba', {
  category: 'shore', pattern: 'coral', top: 'polyps', solid: false, aquatic: true,
  shape: [
    [[.16, 0, .30], [.83, .17, .72]],
    [[.16, .17, .33], [.36, .53, .56]],
    [[.38, .17, .46], [.62, .74, .73]],
    [[.65, .17, .22], [.85, .62, .46]],
  ],
})
