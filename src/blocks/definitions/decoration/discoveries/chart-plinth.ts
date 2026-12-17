import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.ChartPlinth, 'Peilsockel', '#b9a270', {
  category: 'ornaments', pattern: 'compass', solid: true,
  shape: [
    [[.08, 0, .08], [.92, .18, .92]], [[.20, .18, .20], [.80, .81, .80]], [[.09, .81, .09], [.91, 1, .91]],
  ], output: 1, ingredients: [[Block.SunstoneBrick, 2], [Item.CopperIngot, 1]],
})
