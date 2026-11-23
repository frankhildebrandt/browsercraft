import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.RunePavement, 'Runenpflaster', '#656879', {
  category: 'stone', pattern: 'runicInlay', output: 4,
  ingredients: [[Block.CryptMasonry, 3], [Block.Quartz, 1]],
})
