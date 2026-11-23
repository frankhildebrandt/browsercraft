import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'

export default new ArchitecturalBlock(Block.OakWindow, 'Eichenfenster', '#a36f42', 'window', Block.Boards, {
  wood: true, tint: 0xb7e4ef,
})
