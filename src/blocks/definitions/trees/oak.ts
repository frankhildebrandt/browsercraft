import { Block } from '../../../world/block-ids'
import { SaplingBlock } from '../../families/sapling-block'

export default new SaplingBlock(0, {
  leaves: Block.Leaves, log: Block.Log, kind: 'oak', color: '#578442',
  name: 'Eichel', sprout: 'Eichensetzling',
})
