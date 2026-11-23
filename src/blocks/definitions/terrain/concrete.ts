import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.Concrete, 'Beton', '#a6adb0', 1,
  { dark: [105, 111, 112], light: [180, 183, 174], pattern: 'grain' },
  { tier: 1 })
