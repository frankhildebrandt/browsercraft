import { Block } from '../../../world/block-ids'
import { DockBlock } from '../../families/dock-block'
import { blockAudioProfiles } from '../../block-audio'

export default new DockBlock(Block.Dock, 'Bootssteg', '#b4845e', undefined, { audio: blockAudioProfiles.wood, textures: 'Boards' })
