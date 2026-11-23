import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.PaperLantern, 'Papierlaterne', '#daa46d', {
  category: 'light', pattern: 'lantern', top: 'boards', shape: 'lantern', fuel: true, output: 2,
  ingredients: [[Item.Rod, 2], [Block.Leaves, 1], [Block.Glow, 1]],
})
