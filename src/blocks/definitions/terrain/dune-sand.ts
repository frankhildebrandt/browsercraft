import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.DuneSand, 'Dünensand', '#e8ad59', .34,
  { dark: [169, 113, 59], light: [239, 193, 113], pattern: 'bands' },
  { preferredTool: 'shovel' })
