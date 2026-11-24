import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { leadedPaneForm } from './oak-window'

export default new ArchitecturalBlock(Block.RootVioletGlass, 'Violettes Bleiglas', '#5741a5',
  leadedPaneForm, Block.MossedAshlar, { tint: 0x8754ff })
