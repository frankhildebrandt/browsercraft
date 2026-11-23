import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.klippen, 'Brandungsfries', '#a2afad', {
  category: 'ornaments', pattern: 'tideInlay', output: 4, ingredients: [[Block.Chalk, 3], [Block.Shale, 1]],
})
