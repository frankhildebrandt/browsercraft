import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.Brick, 'Ziegel', '#a96149', 1,
  { dark: [117, 56, 42], light: [185, 104, 73], pattern: 'brick' },
  { tier: 1 })
