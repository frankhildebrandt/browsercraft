import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { leadedPaneForm } from './oak-window'

export default new ArchitecturalBlock(Block.RootAmberGlass, 'Bernsteinfarbenes Bleiglas', '#cc742a',
  leadedPaneForm, Block.MossedAshlar, { tint: 0xff710e })
