import { Block } from '../../../world/block-ids'
import { BlockType } from '../../block-type'
import { blockAudioProfiles } from '../../block-audio'

/** A blasting crate (Sprengkiste): it never burns away, a flame or another blast primes it instead. */
export default new BlockType(Block.Tnt, 'TNT', '#5c3e2a', .3, {
  audio: blockAudioProfiles.wood,
  textures: { side: 'TntSide', top: 'TntTop', bottom: 'TntBottom' },
})
