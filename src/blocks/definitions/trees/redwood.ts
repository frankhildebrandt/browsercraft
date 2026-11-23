import { Block } from '../../../world/block-ids'
import { SaplingBlock } from '../../families/sapling-block'

export default new SaplingBlock(12, {
  leaves: Block.RedwoodLeaves, log: Block.RedwoodLog, kind: 'spruce', color: '#5a7744',
  name: 'Mammutbaumzapfen', sprout: 'Mammutbaumsetzling',
})
