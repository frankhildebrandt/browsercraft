import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { bridgeCable } from '../../../families/bridge-cable'

export default new ArchitecturalBlock(Block.IronBridgeCable, 'Eisentragseil', '#505957',
  bridgeCable(.022), Block.IronCasement, { solid: false })
