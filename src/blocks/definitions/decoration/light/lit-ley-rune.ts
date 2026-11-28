import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.LitLeyRune, 'Erwachte Leyrune', '#cd96ff', {
  category: 'masonry', pattern: 'amethystVault', inspection: 'ley',
  light: { kind: 'glow', color: 0xcb91ff, reach: 12, power: 9, height: .65, tintSurface: true,
    particles: { color: [1.5, .68, 2] }, distant: { color: [.8, .4, 1], core: [2.2, 1.4, 3] } },
})
