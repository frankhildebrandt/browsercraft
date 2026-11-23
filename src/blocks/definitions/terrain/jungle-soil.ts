import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.JungleSoil, 'Dschungelboden', '#407544', .34,
  { dark: [37, 65, 36], light: [91, 131, 65], pattern: 'clods' },
  { preferredTool: 'shovel', grass: 'tropical' })
