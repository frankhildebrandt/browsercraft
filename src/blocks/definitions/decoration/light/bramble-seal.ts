import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.BrambleSeal, 'Verwittertes Dornsiegel', '#9b7d46', {
  category: 'ornaments', pattern: 'wardLight', useReplacement: Block.Air,
  ingredients: [[Block.BrambleRelief, 1], [Block.MossedAshlar, 1], [Item.Crystal, 1]],
  light: { kind: 'glow', color: 0xdede92, reach: 10, power: 10, height: .77,
    particles: { color: [1.45, 1.81, .55] }, distant: { color: [.79, 1, .35], core: [1.8, 2, .75] } },
})
