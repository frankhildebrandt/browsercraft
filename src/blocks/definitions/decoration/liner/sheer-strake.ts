import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.SheerStrake, 'Rumpfplatte mit Goldlinie', '#24272c', {
  category: 'metal', pattern: 'sheerLine', output: 4, ingredients: [[Block.HullPlate, 4], [Item.GoldIngot, 1]],
})
