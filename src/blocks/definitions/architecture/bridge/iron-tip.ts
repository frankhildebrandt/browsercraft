import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { bridgeHangerTip } from '../../../families/bridge-cable'

export default new ArchitecturalBlock(Block.IronBridgeTip, 'Eisenseilklemme', '#505957',
  bridgeHangerTip(.018), Block.IronCasement, { solid: false })
