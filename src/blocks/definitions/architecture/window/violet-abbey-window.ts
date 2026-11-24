import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { windowForm } from './oak-window'

export default new ArchitecturalBlock(Block.VioletAbbeyWindow, 'Violettes Abteifenster', '#595260',
  windowForm, Block.CryptMasonry, { tint: 0xb595ff })
