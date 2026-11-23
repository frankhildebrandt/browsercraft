import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.Needles, 'Nadelzweige', '#31594d', .24,
  { dark: [33, 64, 53], light: [78, 123, 94], pattern: 'needles' },
  { render: 'foliage', occludes: false, burnTicks: 12, tree: 'canopy' })
