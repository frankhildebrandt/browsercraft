import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { windowForm } from './oak-window'

export default new ArchitecturalBlock(Block.IronWindow, 'Eisenfenster mit Blauglas', '#8b939e', windowForm, Block.IronCasement, {
  tint: 0x6fb9f0,
})
