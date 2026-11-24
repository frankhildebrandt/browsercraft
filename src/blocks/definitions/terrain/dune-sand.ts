import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'
import { blockAudioProfiles } from '../../block-audio'

export default new TerrainBlock(Block.DuneSand, 'Dünensand', '#e8ad59', .34,
  { dark: [169, 113, 59], light: [239, 193, 113], pattern: 'bands' },
  { audio: blockAudioProfiles.sand, preferredTool: 'shovel' })
