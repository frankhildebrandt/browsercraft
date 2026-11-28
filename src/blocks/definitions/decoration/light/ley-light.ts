import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.LeyLight, 'Leykristall', '#ca88ff', {
  category: 'light', pattern: 'lens', ingredients: [[Block.Amethyst, 1], [Item.Crystal, 1]],
  light: { kind: 'glow', color: 0xc48aff, reach: 16, power: 14, height: .7, tintSurface: true,
    particles: { color: [1.55, .60, 2.3] }, distant: { color: [.75, .42, 1], core: [2.7, 1.4, 3.4] } },
  shape: [[[.32, 0, .32], [.68, .18, .68]], [[.16, .18, .16], [.84, .68, .84]],
    [[.26, .68, .26], [.74, .84, .74]], [[.4, .84, .4], [.6, 1, .6]]],
})
