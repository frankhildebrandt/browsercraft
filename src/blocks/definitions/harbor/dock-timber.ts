import { Block } from '../../../world/block-ids'
import { DockBlock } from '../../families/dock-block'
import { blockAudioProfiles } from '../../block-audio'

export default new DockBlock(Block.DockTimber, 'Stegbalken', '#78523b', undefined, { audio: blockAudioProfiles.wood, textures: 'Bark' })
