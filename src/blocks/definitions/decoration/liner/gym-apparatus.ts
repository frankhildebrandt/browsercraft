import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.GymApparatus, 'Elektrisches Reitgerät des Turnsaals', '#7a4a2f', {
  category: 'interior', pattern: 'seat', top: 'panel', rest: { kind: 'seat', height: .76 },
  shape: [[[.3, 0, .3], [.7, .08, .7]], [[.42, .08, .42], [.58, .5, .58]], [[.22, .5, .08], [.78, .76, .92]], [[.4, .76, .1], [.6, .96, .22]]],
  ingredients: [[Block.WoodenSeat, 1], [Item.IronIngot, 1], [Item.CopperIngot, 1]],
})
