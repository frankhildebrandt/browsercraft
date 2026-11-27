import { Block } from '../../../world/block-ids'
import { BlockType } from '../../block-type'
import { blockAudioProfiles } from '../../block-audio'

/** A paper-wrapped blasting charge: it never burns away, a flame or another blast primes it instead. */
export default new BlockType(Block.Tnt, 'TNT', '#b8382c', .3, {
  audio: blockAudioProfiles.cloth,
  textures: { side: 'TntSide', top: 'TntTop', bottom: 'TntBottom' },
})
