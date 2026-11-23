import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'

export default new ArchitecturalBlock(Block.BirchWindow, 'Birkenfenster', '#d9c49f', 'window', Block.BirchBoards, {
  wood: true, tint: 0xd7edf3,
})
