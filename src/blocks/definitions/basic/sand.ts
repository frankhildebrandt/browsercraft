import { Block } from '../../../world/block-ids'
import { BlockType } from '../../block-type'
import { blockAudioProfiles } from '../../block-audio'

export default new BlockType(Block.Sand, 'Sand', '#e4be79', .32, { audio: blockAudioProfiles.sand, preferredTool: 'shovel', textures: 'Sand' })
