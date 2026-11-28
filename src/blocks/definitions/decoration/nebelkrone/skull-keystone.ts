import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.SkullKeystone, 'Schädelschlussstein', '#cdc2a6', {
  category: 'stone', pattern: 'skullStone', ingredients: [[Block.OssuaryRelief, 2], [Block.Chalk, 1]],
})
