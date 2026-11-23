import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.PalmLeaves, 'Palmwedel', '#528943', .24,
  { dark: [36, 71, 34], light: [112, 157, 73], pattern: 'leaves' },
  { render: 'foliage', occludes: false, burnTicks: 12, tree: 'canopy' })
