import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.Basalt, 'Basalt', '#4d515a', 1.25,
  { dark: [42, 44, 50], light: [99, 100, 111], pattern: 'cracks' },
  { tier: 1 })
