import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.BoilerShell, 'Genieteter Kesselmantel', '#3d4045', {
  category: 'metal', pattern: 'hullRivets', output: 4, ingredients: [[Item.IronIngot, 3]],
})
