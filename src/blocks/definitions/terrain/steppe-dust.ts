import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.SteppeDust, 'Steppenstaub', '#a5a397', .33,
  { dark: [101, 97, 90], light: [180, 177, 159], pattern: 'cracks' }, { preferredTool: 'shovel' })
