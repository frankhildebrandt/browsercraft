import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.kelpkueste, 'Tanggrüne Schuppenkachel', '#507e70', {
  category: 'shore', pattern: 'tideInlay', output: 4, ingredients: [[Block.BlueSlate, 3], [Block.Shale, 1]],
})
