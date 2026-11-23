import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.GraveShale, 'Grabschiefer', '#494554', 1.13,
  { dark: [51, 46, 58], light: [105, 106, 117], pattern: 'bands' }, { tier: 1 })
