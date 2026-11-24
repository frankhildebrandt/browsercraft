import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { connectingFence } from '../fence/oak-fence'

export default new ArchitecturalBlock(Block.HempBridgeGuard, 'Hanfbrückengeländer', '#a48356',
  connectingFence(.45, [[.31, .35, .020], [.78, .82, .020]], [0, .84, .032]), Block.RootWicker, { wood: true })
