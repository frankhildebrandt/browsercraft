import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.reifgrat, 'Reifgrat-Bandstein', '#94b1bb', {
  category: 'masonry', pattern: 'rimeveins', output: 4, ingredients: [[Block.RimeShale, 3], [Block.SnowyGranite, 1]],
})
