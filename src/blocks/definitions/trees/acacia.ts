import { Block } from '../../../world/block-ids'
import { SaplingBlock } from '../../families/sapling-block'

export default new SaplingBlock(9, {
  leaves: Block.AcaciaLeaves, log: Block.AcaciaLog, kind: 'pine-scrub', color: '#83924b',
  name: 'Akaziensamen', sprout: 'Akaziensetzling',
})
