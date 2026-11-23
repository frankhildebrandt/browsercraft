import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.ShellGravel, 'Muschelkies', '#a9a594', .46,
  { dark: [101, 108, 103], light: [194, 188, 159], pattern: 'grain' }, { preferredTool: 'shovel' })
