import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.FunnelPlate, 'Schornsteinblech in Ockergelb', '#c8943f', {
  category: 'metal', pattern: 'hullRivets', output: 4, ingredients: [[Block.HullPlate, 4], [Block.AmberClay, 1]],
})
