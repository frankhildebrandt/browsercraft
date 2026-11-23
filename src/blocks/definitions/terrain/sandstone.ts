import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.Sandstone, 'Sandstein', '#c5844e', .83,
  { dark: [153, 91, 59], light: [226, 168, 105], pattern: 'bands' },
  { tier: 1 })
