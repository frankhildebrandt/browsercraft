import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'
import { blockAudioProfiles } from '../../block-audio'

export default new TerrainBlock(Block.Silt, 'Schlick', '#877361', .34,
  { dark: [82, 65, 50], light: [145, 125, 103], pattern: 'bands' },
  { audio: blockAudioProfiles.mud, preferredTool: 'shovel' })
