import { lampLight } from '../../basic/glow'
import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'
import type { BoxParts } from '../../../block-geometry'

export const lanternShape: BoxParts = [[[.22, 0, .22], [.78, .77, .78]]]
/** Light of the lanterns sharing `lanternShape`, centered in their glass. */
export const lanternLight = lampLight(.4)

export default new DecorativeBlock(Block.CopperLantern, 'Kupferlaterne', '#a66f43', {
  category: 'light', light: lanternLight, pattern: 'lantern', top: 'metal', shape: lanternShape, output: 2,
  ingredients: [[Item.CopperIngot, 1], [Block.Glow, 1]],
})
