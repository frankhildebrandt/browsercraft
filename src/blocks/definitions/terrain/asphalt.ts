import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.Asphalt, 'Asphalt', '#3f4850', 1,
  { dark: [39, 45, 49], light: [97, 106, 111], pattern: 'grain' },
  { tier: 1 })
