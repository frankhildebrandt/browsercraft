import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'
import { blockAudioProfiles } from '../../block-audio'

export default new TerrainBlock(Block.CoralSand, 'Korallensand', '#efe0b3', .34,
  { dark: [176, 157, 123], light: [244, 228, 185], pattern: 'grain' },
  { audio: blockAudioProfiles.sand, preferredTool: 'shovel' })
