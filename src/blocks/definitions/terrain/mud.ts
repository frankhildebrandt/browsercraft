import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'
import { blockAudioProfiles } from '../../block-audio'

export default new TerrainBlock(Block.Mud, 'Schlamm', '#685449', .27,
  { dark: [57, 45, 38], light: [119, 99, 82], pattern: 'cracks', roughness: .64 },
  { audio: blockAudioProfiles.mud, preferredTool: 'shovel' })
