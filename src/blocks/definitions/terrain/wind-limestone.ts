import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.WindLimestone, 'Windkalk', '#969b92', 1.15,
  { dark: [86, 93, 93], light: [174, 174, 158], pattern: 'bands' }, { tier: 1 })
