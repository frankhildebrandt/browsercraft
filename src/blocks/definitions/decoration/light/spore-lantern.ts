import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.SporeLantern, 'Sporenleuchte', '#bb6ce0', {
  category: 'light', pattern: 'veil',
  shape: [
    [[.21, 0, .21], [.79, .15, .79]], [[.39, .12, .39], [.61, .33, .61]],
    [[.24, .29, .24], [.76, .68, .76]], [[.37, .67, .37], [.63, .8, .63]],
  ],
  ingredients: [[Block.GroundSpore, 1], [Item.Glass, 2], [Block.RootWicker, 2]],
  light: { kind: 'spore', color: 0xde79ff, reach: 15, power: 11, height: .64,
    particles: { color: [1.83, .51, 2.52] }, distant: { color: [.84, .38, 1], core: [2.31, 1.21, 3.07] } },
})
