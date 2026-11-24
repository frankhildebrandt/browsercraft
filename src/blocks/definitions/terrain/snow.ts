import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'
import { blockAudioProfiles } from '../../block-audio'

export default new TerrainBlock(Block.Snow, 'Schnee', '#e7f0f4', .19,
  { dark: [181, 203, 219], light: [253, 250, 245], pattern: 'grain' },
  { audio: blockAudioProfiles.snow, preferredTool: 'shovel' })
