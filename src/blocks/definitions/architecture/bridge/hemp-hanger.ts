import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { bridgeHanger } from '../../../families/bridge-cable'

export default new ArchitecturalBlock(Block.HempBridgeHanger, 'Hanfabhängung', '#a48356',
  bridgeHanger(.023), Block.RootWicker, { solid: false, wood: true })
