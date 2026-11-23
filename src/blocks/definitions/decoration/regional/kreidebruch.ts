import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.kreidebruch, 'Blendkreidefries', '#c0c2b6', {
  category: 'ornaments', pattern: 'limestoneRib', output: 4, ingredients: [[Block.Chalk, 3], [Block.WhiteSand, 1]],
})
