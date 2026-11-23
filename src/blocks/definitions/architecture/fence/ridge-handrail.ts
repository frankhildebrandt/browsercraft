import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { connectingFence } from './oak-fence'

const handrail = connectingFence(.38, [[.76, .92, .11]], [0, .95, .11])

export default new ArchitecturalBlock(Block.RidgeHandrail, 'Berghandlauf', '#6c5140', handrail, Block.TarredTimber, { wood: true })
