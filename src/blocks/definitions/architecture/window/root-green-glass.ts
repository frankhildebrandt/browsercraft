import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { leadedPaneForm } from './oak-window'

export default new ArchitecturalBlock(Block.RootGreenGlass, 'Moosgrünes Bleiglas', '#348761',
  leadedPaneForm, Block.MossedAshlar, { tint: 0x24dd77 })
