import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.FjordTurf, 'Fjordweide', '#9c9750', .34,
  { dark: [86, 86, 36], light: [168, 158, 77], pattern: 'clods' }, { preferredTool: 'shovel', grass: 'dry' })
