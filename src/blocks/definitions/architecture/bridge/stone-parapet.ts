import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { connectingFence } from '../fence/oak-fence'

export const parapet = connectingFence(.30, [[0, .63, .13], [.63, .74, .18]], [0, .76, .18], .79)

export default new ArchitecturalBlock(Block.StoneBridgeParapet, 'Steinerne Brüstung', '#919391', parapet, Block.CutStone)
