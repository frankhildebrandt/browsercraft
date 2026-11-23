import { Block } from '../../../world/block-ids'
import { SaplingBlock } from '../../families/sapling-block'

export default new SaplingBlock(3, {
  leaves: Block.JungleLeaves, log: Block.Log, kind: 'jungle', color: '#4c8c40',
  name: 'Dschungelbaumsamen', sprout: 'Dschungelsetzling',
})
