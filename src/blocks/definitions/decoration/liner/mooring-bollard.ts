import { Block, Item } from '../../../../world/block-ids'
import { FacingFurniture } from '../../../families/facing-furniture'

export default new FacingFurniture(Block.MooringBollard, 'Doppelpoller', '#2d2f34', {
  category: 'metal', pattern: 'metal',
  shape: [[[.06, 0, .28], [.94, .14, .72]], [[.14, .14, .36], [.38, .66, .64]], [[.62, .14, .36], [.86, .66, .64]],
    [[.1, .66, .32], [.42, .78, .68]], [[.58, .66, .32], [.9, .78, .68]]],
  ingredients: [[Item.IronIngot, 3]],
})
