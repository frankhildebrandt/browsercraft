import { Block } from '../../../../world/block-ids'
import { TerrainBlock } from '../../../families/terrain-block'

export default new TerrainBlock(Block.RimeShale, 'Reifschiefer', '#698995', 1.1,
  { dark: [46, 73, 92], light: [137, 161, 173], pattern: 'bands' }, { tier: 1 })
