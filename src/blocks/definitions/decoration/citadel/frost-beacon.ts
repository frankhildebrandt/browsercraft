import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.FrostBeacon, 'Seelenfeuer', '#71e4fb', {
  category: 'light', pattern: 'rimePrism', ingredients: [[Block.Rimeglass, 2], [Item.Sapphire, 1]],
  light: { kind: 'glow', reach: 21, power: 17, color: 0x4bdfff, height: .65, tintSurface: true,
    particles: { color: [.38, 1.9, 2.6] }, distant: { color: [.2, .86, 1], core: [.9, 2.8, 3.3] } },
})
