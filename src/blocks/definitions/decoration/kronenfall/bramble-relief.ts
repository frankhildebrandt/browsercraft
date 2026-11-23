import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.BrambleRelief, 'Dornwappen', '#727b79', {
  category: 'ornaments', pattern: 'brambleBadge', output: 3, ingredients: [[Block.CrownAshlar, 2], [Item.CopperIngot, 1]],
})
