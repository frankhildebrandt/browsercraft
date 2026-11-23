import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.JungleLeaves, 'Tropenlaub', '#397749', .24,
  { dark: [27, 69, 40], light: [78, 147, 75], pattern: 'leaves' },
  { render: 'foliage', occludes: false, burnTicks: 12, tree: 'canopy' })
