import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'
import { blockAudioProfiles } from '../../block-audio'

export default new TerrainBlock(Block.PaleScree, 'Bleichkies', '#8f958a', .43,
  { dark: [84, 91, 89], light: [161, 167, 147], pattern: 'grain' }, { audio: blockAudioProfiles.gravel, preferredTool: 'shovel' })
