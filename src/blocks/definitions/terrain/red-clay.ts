import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.RedClay, 'Roter Lehm', '#a65a37', .34,
  { dark: [124, 61, 42], light: [187, 112, 68], pattern: 'cracks' },
  { preferredTool: 'shovel' })
