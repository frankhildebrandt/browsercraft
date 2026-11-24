import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'
import { blockAudioProfiles } from '../../block-audio'

export default new TerrainBlock(Block.GlassScree, 'Glasschutt', '#503939', .52,
  { dark: [44, 34, 36], light: [121, 69, 57], pattern: 'cracks', roughness: .57 }, { audio: blockAudioProfiles.gravel, preferredTool: 'shovel' })
