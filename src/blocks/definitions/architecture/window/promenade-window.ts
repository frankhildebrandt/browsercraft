import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { leadedPaneForm } from './oak-window'

export default new ArchitecturalBlock(Block.PromenadeWindow, 'Promenadenfenster im Stahlrahmen', '#e8e5db', leadedPaneForm, Block.WhiteStrake, {
  tint: 0xd6ecef,
})
