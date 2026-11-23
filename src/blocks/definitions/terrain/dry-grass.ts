import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.DryGrass, 'Steppengrasboden', '#beaa59', .34,
  { dark: [107, 93, 47], light: [183, 161, 76], pattern: 'needles' },
  { preferredTool: 'shovel', grass: 'dry' })
