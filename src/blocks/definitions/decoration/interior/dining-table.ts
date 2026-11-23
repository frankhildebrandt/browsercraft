import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'
import type { Box } from '../../../geometry'

const legs: Box[] = [.14, .72].flatMap(x => [.14, .72].map((z): Box => [[x, 0, z], [x + .14, .68, z + .14]]))

export default new DecorativeBlock(Block.DiningTable, 'Tisch aus Eichenholz', '#ac7652', {
  category: 'interior', pattern: 'boards', top: 'parquet', fuel: true,
  shape: [[[.03, .68, .03], [.97, .82, .97]], ...legs],
  ingredients: [[Block.Boards, 3], [Item.Rod, 4]],
})
