import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.Cinder, 'Vulkanasche', '#655556', .34,
  { dark: [55, 44, 44], light: [116, 92, 89], pattern: 'clods' },
  { preferredTool: 'shovel' })
