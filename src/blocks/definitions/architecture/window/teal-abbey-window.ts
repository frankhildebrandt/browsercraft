import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { windowForm } from './oak-window'

export default new ArchitecturalBlock(Block.TealAbbeyWindow, 'Türkisfarbenes Abteifenster', '#595260',
  windowForm, Block.CryptMasonry, { tint: 0x5cdecf })
