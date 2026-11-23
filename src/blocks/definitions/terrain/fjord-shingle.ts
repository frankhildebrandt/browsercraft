import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.FjordShingle, 'Grauer Strandkies', '#777a70', .37,
  { dark: [63, 66, 64], light: [148, 144, 124], pattern: 'cracks', roughness: .9 }, { preferredTool: 'shovel' })
