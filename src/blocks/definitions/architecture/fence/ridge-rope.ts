import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { connectingFence } from './oak-fence'

const rope = connectingFence(.4, [[.35, .40, .032], [.72, .77, .032]], [0, .83, .032])

export default new ArchitecturalBlock(Block.RidgeRope, 'Gratseilgeländer', '#b19771', rope, Block.RootWicker, { wood: true })
