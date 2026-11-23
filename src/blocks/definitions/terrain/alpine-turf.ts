import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.AlpineTurf, 'Alpenrasen', '#83a565', .34,
  { dark: [69, 94, 51], light: [131, 158, 89], pattern: 'clods' },
  { preferredTool: 'shovel', grass: 'alpine' })
