import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.HayBale, 'Gebundener Heuballen', '#c3a052', {
  category: 'rural', pattern: 'hay', shape: [[[.035, 0, .035], [.965, .88, .965]]],
  fuel: true, ingredients: [[Block.DryGrass, 3], [Item.Rod, 1]],
})
