import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { bridgeHanger } from '../../../families/bridge-cable'

export default new ArchitecturalBlock(Block.CopperBridgeHanger, 'Kupferabhängung', '#688d81',
  bridgeHanger(.020), Block.OxidizedCopper, { solid: false })
