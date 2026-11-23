import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.WardLantern, 'Wachtlaterne', '#8e754f', {
  category: 'light', pattern: 'wardLight', harvestByHand: true, output: 2,
  shape: [[[.11, 0, .11], [.89, .14, .89]], [[.25, .14, .25], [.75, .79, .75]], [[.17, .79, .17], [.83, .92, .83]],
    [[.41, .92, .41], [.59, 1, .59]]],
  ingredients: [[Item.CopperIngot, 1], [Item.Crystal, 1], [Block.CrownMarl, 1]],
  light: { kind: 'glow', color: 0xffbd78, reach: 16, power: 11, height: .52, tintSurface: true,
    distant: { color: [1, .60, .30], core: [2.6, 1.72, .91] } },
})
