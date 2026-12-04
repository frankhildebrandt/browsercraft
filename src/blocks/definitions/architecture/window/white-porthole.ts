import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { portholeForm } from './porthole'

export default new ArchitecturalBlock(Block.WhitePorthole, 'Bullauge in weißer Aufbauplatte', '#e8e5db', portholeForm, Block.WhiteStrake, {
  tint: 0xc2e2ea,
})
