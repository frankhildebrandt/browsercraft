import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.Chalk, 'Kreidefels', '#dedbd0', .81,
  { dark: [154, 153, 148], light: [230, 222, 205], pattern: 'bands' },
  { tier: 1 })
