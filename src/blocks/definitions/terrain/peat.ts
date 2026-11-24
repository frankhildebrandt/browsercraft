import { Block } from '../../../world/block-ids'
import { TerrainBlock } from '../../families/terrain-block'
import { blockAudioProfiles } from '../../block-audio'

export default new TerrainBlock(Block.Peat, 'Torf', '#454a30', .34,
  { dark: [41, 42, 26], light: [97, 94, 61], pattern: 'clods' },
  { audio: blockAudioProfiles.mud, preferredTool: 'shovel' })
