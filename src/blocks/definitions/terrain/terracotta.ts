import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.Terracotta, 'Terrakotta', '#b66b4d', .65,
  { dark: [133, 71, 54], light: [209, 128, 90], pattern: 'clods' },
  { preferredTool: 'shovel' })
