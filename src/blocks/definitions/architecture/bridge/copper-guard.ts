import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { connectingFence } from '../fence/oak-fence'

export default new ArchitecturalBlock(Block.CopperBridgeGuard, 'Kupferbrückengeländer', '#688d81',
  connectingFence(.44, [[.39, .43, .026], [.80, .85, .024]], [0, .85, .036]), Block.OxidizedCopper)
