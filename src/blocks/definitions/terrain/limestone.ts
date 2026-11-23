import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.Limestone, 'Kalkstein', '#d7c5a2', 1,
  { dark: [133, 123, 104], light: [228, 214, 180], pattern: 'bands' },
  { tier: 1 })
