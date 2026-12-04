import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

import { lampLight } from '../../basic/glow'

export const cabinLight = { ...lampLight(.7), reach: 22, power: 44 }

export default new DecorativeBlock(Block.ElectricLamp, 'Elektrische Deckenleuchte', '#e9d9a8', {
  category: 'light', pattern: 'cutGlass', light: cabinLight, solid: false, output: 2,
  shape: [[[.34, .88, .34], [.66, 1, .66]], [[.22, .62, .22], [.78, .9, .78]], [[.36, .52, .36], [.64, .64, .64]]],
  ingredients: [[Item.Glass, 1], [Item.CopperIngot, 1], [Block.Glow, 1]],
})
