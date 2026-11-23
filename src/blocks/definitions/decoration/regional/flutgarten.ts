import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.flutgarten, 'Gezeitenpflaster', '#719d8f', {
  category: 'shore', pattern: 'tideInlay', output: 4, ingredients: [[Block.TideLimestone, 3], [Block.CoralSand, 1]],
})
