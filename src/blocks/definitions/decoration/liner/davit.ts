import { Block, Item } from '../../../../world/block-ids'
import { FacingFurniture } from '../../../families/facing-furniture'

export default new FacingFurniture(Block.Davit, 'Welin-Davit', '#e6e3d9', {
  category: 'metal', pattern: 'metal',
  shape: [[[.3, 0, .3], [.7, .14, .7]], [[.42, .14, .42], [.58, 1, .58]], [[.42, .84, .58], [.58, 1, 1]], [[.36, .3, .36], [.64, .44, .64]]],
  ingredients: [[Item.IronIngot, 2], [Block.RopeCoil, 1]],
})
