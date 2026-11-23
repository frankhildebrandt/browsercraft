import { Block } from '../../../world/block-ids'
import { SaplingBlock } from '../../families/sapling-block'

export default new SaplingBlock(11, {
  leaves: Block.MapleLeaves, log: Block.MapleLog, kind: 'oak', color: '#b27848',
  name: 'Ahornsamen', sprout: 'Ahornsetzling',
})
