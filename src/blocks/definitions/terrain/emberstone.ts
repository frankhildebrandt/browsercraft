import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.Emberstone, 'Glutgestein', '#dc632a', 1.3,
  { dark: [42, 34, 39], light: [111, 68, 58], pattern: 'embers' },
  { tier: 1 })
