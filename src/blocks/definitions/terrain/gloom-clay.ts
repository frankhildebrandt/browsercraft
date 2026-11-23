import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.GloomClay, 'Brachenlehm', '#5b554b', .40,
  { dark: [53, 49, 49], light: [111, 107, 87], pattern: 'cracks' }, { preferredTool: 'shovel' })
