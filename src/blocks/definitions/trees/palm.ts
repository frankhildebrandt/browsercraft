import { Block } from '../../../world/block-ids'
import { SaplingBlock } from '../../families/sapling-block'

export default new SaplingBlock(5, {
  leaves: Block.PalmLeaves, log: Block.Log, kind: 'palm', color: '#7b9a4c',
  name: 'Palmsamen', sprout: 'Palmenkeimling',
})
