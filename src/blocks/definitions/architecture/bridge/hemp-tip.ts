import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { bridgeHangerTip } from '../../../families/bridge-cable'

export default new ArchitecturalBlock(Block.HempBridgeTip, 'Hanfseilklemme', '#a48356',
  bridgeHangerTip(.026), Block.RootWicker, { wood: true, solid: false })
