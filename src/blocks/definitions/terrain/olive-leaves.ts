import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.OliveLeaves, 'Olivenlaub', '#899268', .24,
  { dark: [54, 68, 39], light: [149, 157, 104], pattern: 'leaves' },
  { render: 'foliage', occludes: false, burnTicks: 12, tree: 'canopy' })
