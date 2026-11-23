import { Block } from '../../../world/block-ids'
import { SaplingBlock } from '../../families/sapling-block'

export default new SaplingBlock(15, {
  leaves: Block.PalmLeaves, log: Block.AcaciaLog, kind: 'palm', color: '#829b50',
  name: 'Lagunenpalmsamen', sprout: 'Lagunenpalmenkeimling', biome: 'perlenlagune',
})
