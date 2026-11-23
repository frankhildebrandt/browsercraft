import { Block } from '../../../world/block-ids'
import { SaplingBlock } from '../../families/sapling-block'

export default new SaplingBlock(10, {
  leaves: Block.CedarLeaves, log: Block.CedarLog, kind: 'spruce', color: '#597958',
  name: 'Zedernzapfen', sprout: 'Zedernsetzling',
})
