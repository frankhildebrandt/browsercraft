import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.SpringValve, 'Quellschieber', '#587b75', {
  category: 'metal', pattern: 'stormRivets', useReplacement: Block.Air,
  ingredients: [[Block.WindAshlar, 1], [Block.OxidizedCopper, 2]],
})
