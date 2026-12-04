import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.StaircaseClock, 'Uhrenrelief der Großen Treppe', '#7b5330', {
  category: 'ornaments', pattern: 'honourClock', inspection: 'sundial',
  ingredients: [[Block.WoodPaneling, 2], [Item.GoldIngot, 1], [Item.Glass, 1]],
})
