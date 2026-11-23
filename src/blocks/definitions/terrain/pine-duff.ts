import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.PineDuff, 'Nadelwaldboden', '#76643d', .34,
  { dark: [75, 55, 32], light: [143, 116, 72], pattern: 'needles' },
  { preferredTool: 'shovel' })
