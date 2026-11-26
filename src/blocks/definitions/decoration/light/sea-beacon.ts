import { lampLight } from '../../basic/glow'
import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.SeaBeacon, 'Bakenfeuer', '#9e5040', {
  category: 'light', light: lampLight(.49), pattern: 'signal', top: 'metal',
  shape: [
    [[.17, 0, .17], [.83, .20, .83]],
    [[.26, .20, .26], [.74, .78, .74]],
    [[.13, .78, .13], [.87, .91, .87]],
  ],
  ingredients: [[Item.CopperIngot, 2], [Block.Glow, 1]],
})
