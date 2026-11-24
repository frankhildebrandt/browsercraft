import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { bridgeHanger } from '../../../families/bridge-cable'

export default new ArchitecturalBlock(Block.IronBridgeHanger, 'Eisenabhängung', '#505957',
  bridgeHanger(.016), Block.IronCasement, { solid: false })
