import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { bridgeCable } from '../../../families/bridge-cable'

export default new ArchitecturalBlock(Block.CopperBridgeCable, 'Kupfertragseil', '#688d81',
  bridgeCable(.027), Block.OxidizedCopper, { solid: false })
