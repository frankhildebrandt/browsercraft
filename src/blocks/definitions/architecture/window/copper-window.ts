import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { windowForm } from './oak-window'

export default new ArchitecturalBlock(Block.CopperWindow, 'Kupferfenster mit Bernsteinglas', '#ba8050', windowForm, Block.CopperPanel, {
  tint: 0xffbe70,
})
