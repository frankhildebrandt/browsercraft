import { Block } from '../../../../world/block-ids'
import { TerrainBlock } from '../../../families/terrain-block'

export default new TerrainBlock(Block.TideLimestone, 'Gezeitenkalk', '#7caaa1', 1.1,
  { dark: [65, 99, 95], light: [160, 184, 161], pattern: 'bands' }, { tier: 1 })
