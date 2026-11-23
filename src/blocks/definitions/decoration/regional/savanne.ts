import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.savanne, 'Akaziensonnenpaneel', '#b3764d', {
  category: 'wood', pattern: 'sunCourse', fuel: true, output: 4, ingredients: [[Block.AcaciaBoards, 3], [Block.RedSand, 1]],
})
