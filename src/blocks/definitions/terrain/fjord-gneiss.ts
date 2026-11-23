import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.FjordGneiss, 'Fjordgneis', '#666b67', 1.2,
  { dark: [58, 62, 61], light: [131, 130, 113], pattern: 'bands' }, { tier: 1 })
