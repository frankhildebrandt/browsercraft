import { Block } from '../../../world/block-ids'
import { SaplingBlock } from '../../families/sapling-block'

export default new SaplingBlock(7, {
  leaves: Block.AutumnLeaves, log: Block.LarchLog, kind: 'spruce', color: '#c1854d',
  name: 'Lärchenzapfen', sprout: 'Lärchensetzling',
})
