import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.SulfurVent, 'Schwefelaustritt', '#5e652d', {
  category: 'light', pattern: 'sulfurVeins',
  shape: [
    [[.08, 0, .15], [.91, .16, .79]], [[.18, .12, .22], [.46, .35, .62]],
    [[.57, .12, .32], [.81, .28, .71]], [[.37, .09, .34], [.65, .17, .58]],
  ],
  light: { kind: 'glow', color: 0xb6e461, reach: 9, power: 8, height: .24, flicker: true,
    particles: { color: [.77, 1.3, .36], motion: 'mist' }, distant: { color: [.62, .87, .21], core: [1.43, 2.3, .63] } },
  ingredients: [[Block.Basalt, 1], [Block.Obsidian, 1], [Block.Sulfur, 1]],
})
