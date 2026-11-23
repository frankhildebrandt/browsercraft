import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.Granite, 'Granit', '#a495a0', 1.3,
  { dark: [102, 92, 100], light: [172, 152, 153], pattern: 'clods' },
  { tier: 1 })
