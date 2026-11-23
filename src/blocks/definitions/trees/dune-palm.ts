import { Block } from '../../../world/block-ids'
import { SaplingBlock } from '../../families/sapling-block'

export default new SaplingBlock(14, {
  leaves: Block.AcaciaLeaves, log: Block.AcaciaLog, kind: 'palm', color: '#83924b',
  name: 'Dünenpalmsamen', sprout: 'Dünenpalmenkeimling', biome: 'gipsduenen',
})
