import { Block } from '../../../world/block-ids'
import { SaplingBlock } from '../../families/sapling-block'

export default new SaplingBlock(1, {
  leaves: Block.OliveLeaves, log: Block.Log, kind: 'oak', color: '#789053',
  name: 'Olivenkern', sprout: 'Olivensetzling',
})
