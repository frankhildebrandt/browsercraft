import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.Ice, 'Eis', '#8ac4db', .65,
  { dark: [76, 139, 173], light: [192, 229, 236], pattern: 'ice' },
  { tier: 1, floats: true, skyTransmission: .42 })
