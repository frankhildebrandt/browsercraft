import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.BarleyMeasure, 'Maß geschälter Graugerste', '#d2ab67', {
  category: 'rural', pattern: 'weave', top: 'hay',
  recipeStation: 'stamp', ingredients: [[Item.GreyBarley, 3]],
  shape: [[[.19, 0, .19], [.81, .21, .81]], [[.12, .21, .12], [.88, .52, .88]], [[.2, .52, .2], [.8, .6, .8]]],
})
