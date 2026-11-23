import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.AshenMoor, 'Grautorf', '#555e52', .4,
  { dark: [44, 52, 49], light: [115, 116, 90], pattern: 'clods' }, { preferredTool: 'shovel' })
