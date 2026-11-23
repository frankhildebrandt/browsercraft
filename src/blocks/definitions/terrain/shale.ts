import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.Shale, 'Schiefer', '#626d82', 1,
  { dark: [65, 76, 88], light: [130, 142, 156], pattern: 'bands' },
  { tier: 1 })
