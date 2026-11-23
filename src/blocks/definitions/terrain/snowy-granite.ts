import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'

export default new TerrainBlock(Block.SnowyGranite, 'Schneegranit', '#c6ced6', 1.3,
  { dark: [90, 86, 95], light: [156, 151, 156], pattern: 'snow-cap' },
  { tier: 1, drop: Block.Granite }, { top: Block.Snow, bottom: Block.Granite })
