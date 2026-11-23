import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.Silt, 'Schlick', '#877361', .34,
  { dark: [82, 65, 50], light: [145, 125, 103], pattern: 'bands' },
  { preferredTool: 'shovel' })
