import { Block, Item } from '../../../../world/block-ids'
import { FacingFurniture } from '../../../families/facing-furniture'

export default new FacingFurniture(Block.ShipWheel, 'Steuerrad', '#8b5e34', {
  category: 'wood', pattern: 'panel', fuel: true,
  shape: [[[.4, 0, .4], [.6, .5, .6]], [[.46, .14, .3], [.54, .98, .4]], [[.04, .52, .3], [.96, .6, .4]],
    [[.2, .26, .3], [.8, .34, .4]], [[.2, .78, .3], [.8, .86, .4]], [[.2, .26, .3], [.28, .86, .4]], [[.72, .26, .3], [.8, .86, .4]],
    [[.44, .48, .4], [.56, .64, .6]]],
  ingredients: [[Block.Boards, 2], [Item.Rod, 4], [Item.CopperIngot, 1]],
})
