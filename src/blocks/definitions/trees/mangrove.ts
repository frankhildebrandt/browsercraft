import { Block } from '../../../world/block-ids'
import { SaplingBlock } from '../../families/sapling-block'

export default new SaplingBlock(8, {
  leaves: Block.MangroveLeaves, log: Block.MangroveLog, kind: 'willow', color: '#4e8b61',
  name: 'Mangrovenkeim', sprout: 'Mangrovensetzling',
})
