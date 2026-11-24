import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { bridgeHangerTip } from '../../../families/bridge-cable'

export default new ArchitecturalBlock(Block.CopperBridgeTip, 'Kupferseilklemme', '#688d81',
  bridgeHangerTip(.022), Block.OxidizedCopper, { solid: false })
