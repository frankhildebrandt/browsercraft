import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.CompassMosaic, 'Windrosenmosaik', '#52636b', {
  category: 'stone', pattern: 'ashlar', top: 'compass', output: 2,
  ingredients: [[Block.CutStone, 2], [Item.CopperIngot, 1]],
})
