import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.Bookcase, 'Bücherregal', '#815033', {
  category: 'interior', pattern: 'books', top: 'boards', fuel: true,
  shape: [[[.06, 0, .06], [.94, 1, .94]]],
})
