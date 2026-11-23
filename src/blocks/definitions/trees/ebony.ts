import { Block } from '../../../world/block-ids'
import { SaplingBlock } from '../../families/sapling-block'

export default new SaplingBlock(13, {
  leaves: Block.EbonyLeaves, log: Block.EbonyLog, kind: 'jungle', color: '#476a42',
  name: 'Ebenholzsamen', sprout: 'Ebenholzsetzling',
})
