import { Block } from '../../../../world/block-ids'
import { TerrainBlock } from '../../../families/terrain-block'

export default new TerrainBlock(Block.VioletTuff, 'Violetttuff', '#655674', 1.1,
  { dark: [65, 52, 77], light: [124, 103, 145], pattern: 'cracks' }, { tier: 1 })
