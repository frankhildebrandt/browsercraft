import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { windowForm } from './oak-window'

export default new ArchitecturalBlock(Block.BirchWindow, 'Birkenfenster', '#d9c49f', windowForm, Block.BirchBoards, {
  wood: true, tint: 0xd7edf3,
})
