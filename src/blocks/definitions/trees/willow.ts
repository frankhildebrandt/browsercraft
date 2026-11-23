import { Block } from '../../../world/block-ids'
import { SaplingBlock } from '../../families/sapling-block'

export default new SaplingBlock(2, {
  leaves: Block.WillowLeaves, log: Block.Log, kind: 'willow', color: '#619447',
  name: 'Weidensamen', sprout: 'Weidensetzling',
})
