import { Block } from '../../../../world/block-ids'
import { TerrainBlock } from '../../../families/terrain-block'

export default new TerrainBlock(Block.HeatherTurf, 'Heideboden', '#8d7856', .38,
  { dark: [81, 76, 46], light: [148, 120, 85], pattern: 'clods' }, { preferredTool: 'shovel', grass: 'dry' })
