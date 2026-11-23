import { Block } from '../../../world/block-ids'
import { SaplingBlock } from '../../families/sapling-block'

export default new SaplingBlock(4, {
  leaves: Block.Needles, log: Block.Log, kind: 'spruce', color: '#46734d',
  name: 'Fichtenzapfen', sprout: 'Fichtensetzling',
})
