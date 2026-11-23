import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { windowForm } from './oak-window'

export default new ArchitecturalBlock(Block.StoneWindow, 'Sandsteinfenster', '#bf9669', windowForm, Block.Sandstone, {
  tint: 0xbae3e8,
})
