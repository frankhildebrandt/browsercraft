import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.CrownLimestone, 'Kronenkalk', '#b5b3a2', 1.16,
  { dark: [107, 106, 99], light: [192, 187, 168], pattern: 'bands' }, { tier: 1 })
