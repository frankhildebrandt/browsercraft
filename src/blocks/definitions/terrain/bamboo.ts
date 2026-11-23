import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.Bamboo, 'Bambus', '#94aa51', .24,
  { dark: [79, 101, 41], light: [170, 179, 77], pattern: 'bamboo' },
  { render: 'foliage', occludes: false, burnTicks: 12 })
