import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.Witchglass, 'Irrlichtglas', '#498c75', {
  category: 'light', pattern: 'witchlight', output: 2,
  ingredients: [[Block.GraveShale, 2], [Item.Crystal, 1]],
  light: { kind: 'glow', color: 0x67eeb0, reach: 16, power: 12, height: .5,
    distant: { color: [.29, 1, .64], core: [.7, 2.6, 1.8] } },
})
