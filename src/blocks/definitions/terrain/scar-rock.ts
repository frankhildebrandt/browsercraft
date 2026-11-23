import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.ScarRock, 'Narbenfels', '#813e33', 1.23,
  { dark: [83, 37, 37], light: [167, 75, 52], pattern: 'bands' }, { tier: 1 })
