import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { bridgeCable } from '../../../families/bridge-cable'

export default new ArchitecturalBlock(Block.HempBridgeCable, 'Hanftragseil', '#a48356',
  bridgeCable(.031), Block.RootWicker, { solid: false, wood: true })
