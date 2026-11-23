import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.FallowTurf, 'Brachgrasboden', '#7d774d', .37,
  { dark: [73, 69, 45], light: [144, 136, 80], pattern: 'needles' }, { preferredTool: 'shovel', grass: 'dry' })
