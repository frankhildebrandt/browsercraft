import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.Coral, 'Riffkoralle', '#db7d71', .67,
  { dark: [141, 61, 71], light: [236, 154, 126], pattern: 'coral' },
  { tier: 1 })
