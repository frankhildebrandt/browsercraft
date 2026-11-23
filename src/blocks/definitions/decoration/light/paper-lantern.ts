import { glowLight } from '../../basic/glow'
import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'
import { lanternShape } from './copper-lantern'

export default new DecorativeBlock(Block.PaperLantern, 'Papierlaterne', '#daa46d', {
  category: 'light', light: glowLight, pattern: 'lantern', top: 'boards', shape: lanternShape, fuel: true, output: 2,
  ingredients: [[Item.Rod, 2], [Block.Leaves, 1], [Block.Glow, 1]],
})
