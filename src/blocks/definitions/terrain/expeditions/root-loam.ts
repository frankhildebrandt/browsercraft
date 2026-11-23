import { Block } from '../../../../world/block-ids'
import { TerrainBlock } from '../../../families/terrain-block'

export default new TerrainBlock(Block.RootLoam, 'Wurzelerde', '#655045', .38,
  { dark: [56, 41, 40], light: [113, 84, 55], pattern: 'clods' }, { preferredTool: 'shovel' })
