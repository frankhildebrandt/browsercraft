import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.SpringLoam, 'Quellrasen', '#74864c', .36,
  { dark: [49, 76, 44], light: [141, 155, 85], pattern: 'clods' }, { preferredTool: 'shovel', grass: 'meadow' })
