import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { windowForm } from './oak-window'

export default new ArchitecturalBlock(Block.PilgrimWindow, 'Pilgerfenster', '#8b9b9d', windowForm, Block.CrownAshlar, {
  tint: 0x7898c1,
})
