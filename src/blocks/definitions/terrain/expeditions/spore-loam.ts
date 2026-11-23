import { Block } from '../../../../world/block-ids'
import { TerrainBlock } from '../../../families/terrain-block'

export default new TerrainBlock(Block.SporeLoam, 'Sporenlehm', '#513967', .38,
  { dark: [46, 36, 53], light: [116, 77, 133], pattern: 'clods' }, { preferredTool: 'shovel' })
