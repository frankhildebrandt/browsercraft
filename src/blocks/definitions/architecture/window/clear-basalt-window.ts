import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { observationWindow } from '../../../families/observation-window'

export default new ArchitecturalBlock(Block.ClearBasaltWindow, 'Klares Basaltsichtglas', '#4a4545',
  observationWindow, Block.BasaltBricks, { tint: 0xcdeff3 })
