import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.CrownMarl, 'Auenschotter', '#918b7b', .52,
  { dark: [91, 87, 78], light: [163, 153, 131], pattern: 'grain' }, { preferredTool: 'shovel' })
