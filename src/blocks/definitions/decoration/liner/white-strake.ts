import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.WhiteStrake, 'Weiße Aufbaubeplattung', '#e8e5db', {
  category: 'metal', pattern: 'hullRivets', output: 4, ingredients: [[Block.HullPlate, 4], [Block.Chalk, 1]],
})
