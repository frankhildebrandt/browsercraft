import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.RedDust, 'Rotstaub', '#ad5839', .36,
  { dark: [108, 42, 28], light: [202, 106, 66], pattern: 'clods' }, { preferredTool: 'shovel' })
