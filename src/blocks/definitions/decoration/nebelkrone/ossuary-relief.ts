import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.OssuaryRelief, 'Knochenfries', '#aeab93', {
  category: 'ornaments', pattern: 'boneCarving', output: 3,
  ingredients: [[Block.CryptMasonry, 2], [Block.PaleScree, 1]],
})
