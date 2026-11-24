import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { connectingFence } from '../fence/oak-fence'

export default new ArchitecturalBlock(Block.IronBridgeGuard, 'Eisenbrückengeländer', '#505957',
  connectingFence(.46, [[.23, .26, .014], [.49, .52, .014], [.78, .81, .02]], [0, .84, .03]), Block.IronCasement)
