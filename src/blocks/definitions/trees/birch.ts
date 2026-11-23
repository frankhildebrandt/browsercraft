import { Block } from '../../../world/block-ids'
import { SaplingBlock } from '../../families/sapling-block'

export default new SaplingBlock(6, {
  leaves: Block.BirchLeaves, log: Block.BirchLog, kind: 'poplar', color: '#9da84e',
  name: 'Birkensamen', sprout: 'Birkensetzling',
})
