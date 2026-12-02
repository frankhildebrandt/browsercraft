import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { windowForm } from './oak-window'

export default new ArchitecturalBlock(Block.WhiteCasement, 'Kreideweißes Sprossenfenster', '#f4eee0',
  windowForm, Block.Chalk, { wood: true, tint: 0xc3e0e5 })
