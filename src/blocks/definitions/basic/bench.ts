import { Block } from '../../../world/block-ids'
import { WoodenBlock } from '../../families/wooden-block'

export default new WoodenBlock(Block.Bench, 'Werkbank', '#9e5f40', .5, {
  preferredTool: 'axe', burnTicks: 26, use: 'bench',
  textures: { side: 'Bench', top: 'BenchTop', bottom: 'Boards' },
})
