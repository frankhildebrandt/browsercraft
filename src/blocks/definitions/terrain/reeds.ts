import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.Reeds, 'Schilf', '#9da35a', .24,
  { dark: [92, 92, 45], light: [167, 157, 76], pattern: 'reeds' },
  { render: 'foliage', occludes: false, burnTicks: 12 })
