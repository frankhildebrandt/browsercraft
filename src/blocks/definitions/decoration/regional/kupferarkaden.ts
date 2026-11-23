import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.kupferarkaden, 'Patina-Kassette', '#67977b', {
  category: 'metal', pattern: 'stormRivets', output: 4, ingredients: [[Block.OxidizedCopper, 3], [Block.VioletTuff, 1]],
})
