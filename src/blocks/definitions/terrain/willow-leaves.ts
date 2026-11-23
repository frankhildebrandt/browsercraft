import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.WillowLeaves, 'Weidenlaub', '#66924c', .24,
  { dark: [39, 67, 38], light: [118, 162, 80], pattern: 'leaves' },
  { render: 'foliage', occludes: false, burnTicks: 12, tree: 'canopy' })
